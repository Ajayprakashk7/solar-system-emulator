import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending,
  BackSide,
  BufferGeometry,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  TextureLoader,
  Vector3,
} from 'three';
import names from '@/public/sky/stars.json';
import { labelBounds } from '../motion/placeLabels';
import { ringRadius } from '../lib/geometry.mjs';

const named = Object.entries(names);
// Both layers share the J2000 frame. Remove translation so a journey of a
// few AU cannot make the stars slide about relative to the Milky Way.
const galaxyVertex = `
varying vec2 vUv;
void main() {
  // NASA's plate carrée map has 0h at the centre and RA increasing left.
  vUv = vec2(1.0 - uv.x, uv.y);
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * mat3(modelMatrix) * position, 1.);
}`;
const galaxyFragment = `
uniform sampler2D sky;
varying vec2 vUv;
void main() {
  vec3 flux = texture2D(sky, vUv).rgb;
  vec3 glow = flux * flux * vec3(.66,.64,.81);
  gl_FragColor = vec4(vec3(.006,.012,.024) + glow, 1.);
}`;
const starVertex = `
uniform float dpr;
attribute float magnitude;
attribute float bv;
varying vec3 tint;
varying float light;
void main() {
  // Display-compressed magnitude and B-V. Only the brightest stars bloom.
  light = exp2(-.52 * (magnitude + 1.46));
  vec3 white = vec3(1.,.97,.91);
  tint = mix(vec3(.58,.76,1.), white, smoothstep(-.26,.56,bv));
  tint = mix(tint, vec3(1.,.62,.33), smoothstep(.56,1.70,bv));
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position * 240., 1.);
  gl_PointSize = max(3., (2.7 + 11. * light) * dpr);
}`;
const starFragment = `
varying vec3 tint;
varying float light;
void main(){
  vec2 p = gl_PointCoord - .5;
  float r2 = dot(p,p);
  float core = exp(-44. * r2);
  float halo = exp(-13. * r2) * light * .28;
  float intensity = (core + halo) * (1.95 * light + .08);
  gl_FragColor = vec4(tint * intensity, 1.);
}`;

function starGeometry(data) {
  const buffer = new InterleavedBuffer(data, 5);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new InterleavedBufferAttribute(buffer, 3, 0));
  geometry.setAttribute('magnitude', new InterleavedBufferAttribute(buffer, 1, 3));
  geometry.setAttribute('bv', new InterleavedBufferAttribute(buffer, 1, 4));
  return geometry;
}

const point = new Vector3();
// Project only the named stars when the optional overlay is open. Do not
// put names on top of planets, other labels or the navigation controls.
function placeStarNames(host, data, camera, size, bodies, labels) {
  const { width, height } = size;
  const portrait = height > width;
  const occupied = labels.map(labelBounds).filter(Boolean);
  const focalLength = (height * camera.projectionMatrix.elements[5]) / 2;
  bodies.forEach((body, id) => {
    if (!body.visible) return;
    point.copy(body.position).applyMatrix4(camera.matrixWorldInverse);
    if (point.z >= 0) return;
    const radius = (body.scale.x * (id === 6 ? ringRadius : 1) * focalLength) / -point.z;
    point.applyMatrix4(camera.projectionMatrix);
    occupied.push({
      x: ((1 + point.x) * width) / 2,
      y: ((1 - point.y) * height) / 2,
      half: radius,
      height: radius,
    });
  });
  let count = 0;
  for (const [name, i] of named) {
    point.fromArray(data, i * 5).transformDirection(camera.matrixWorldInverse);
    if (point.z >= 0) continue;
    point.applyMatrix4(camera.projectionMatrix);
    const x = ((1 + point.x) * width) / 2;
    const y = ((1 - point.y) * height) / 2 + 16;
    const half = name.length * 3.7 + 6;
    if (
      x < half ||
      x > width - half - (portrait ? 0 : 62) ||
      y < (portrait ? 145 : 95) ||
      y > height - (portrait ? 205 : 156)
    )
      continue;
    if (
      occupied.some((b) => Math.abs(b.x - x) < half + b.half + 6 && Math.abs(b.y - y) < b.height + 25)
    )
      continue;
    const item = host.children[count++];
    if (item.textContent !== name) item.textContent = name;
    item.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%)';
    occupied.push({ x, y, half, height: 14 });
    if (count === host.children.length) break;
  }
  for (; count < host.children.length; count++) {
    const item = host.children[count];
    if (item.textContent) item.textContent = '';
  }
}

export default function CelestialSky({ preload, immersive, namesRef, objectsRef, labelsRef }) {
  const [galaxy, setGalaxy] = useState(null);
  const [stars, setStars] = useState(null);
  const gl = useThree((s) => s.gl);
  const dpr = useThree((s) => s.viewport.dpr);
  const starMaterial = useRef(null);
  // Load on the first visit to System. Keep the decoded sky for this canvas
  // so switching back and forth never re-uploads the same textures.
  const needed = preload || !!galaxy || !!stars;
  useEffect(() => {
    if (!needed) return;
    const controller = new AbortController();
    const { signal } = controller;
    const texture = new TextureLoader().load('/sky/milkyway.webp', (map) => {
      if (signal.aborted) return;
      gl.initTexture(map);
      setGalaxy(map);
    });
    let geometry;
    fetch('/sky/stars.bin', { signal })
      .then((response) => {
        if (!response.ok) throw Error('Star catalogue unavailable');
        return response.arrayBuffer();
      })
      .then((buffer) => {
        if (signal.aborted || !buffer.byteLength || buffer.byteLength % 20) return;
        const data = new Float32Array(buffer);
        geometry = starGeometry(data);
        setStars({ geometry, data });
      })
      .catch(() => {
        /* Independent of the planet and galaxy layers. */
      });
    return () => {
      controller.abort();
      geometry?.dispose();
      texture.dispose();
    };
  }, [gl, needed]);
  const uniforms = useMemo(() => ({ sky: { value: galaxy } }), [galaxy]);
  useFrame(({ camera, size }) => {
    if (!immersive || !stars) return;
    starMaterial.current.uniforms.dpr.value = dpr;
    if (namesRef.current)
      placeStarNames(
        namesRef.current,
        stars.data,
        camera,
        size,
        objectsRef.current,
        labelsRef.current,
      );
  });
  return (
    <group visible={immersive}>
      {galaxy && (
        <mesh rotation-x={(-84381.448 * Math.PI) / 648000} frustumCulled={false} renderOrder={1}>
          <sphereGeometry args={[300, 48, 24]} />
          <shaderMaterial
            uniforms={uniforms}
            vertexShader={galaxyVertex}
            fragmentShader={galaxyFragment}
            side={BackSide}
            depthWrite={false}
          />
        </mesh>
      )}
      {stars && (
        <points geometry={stars.geometry} frustumCulled={false} renderOrder={-1}>
          <shaderMaterial
            ref={starMaterial}
            uniforms={{ dpr: { value: dpr } }}
            vertexShader={starVertex}
            fragmentShader={starFragment}
            transparent
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </points>
      )}
    </group>
  );
}
