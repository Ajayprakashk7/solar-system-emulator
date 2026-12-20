'use client';

import { useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { DoubleSide, TextureLoader } from 'three';
import { ringRadius } from '../lib/geometry.mjs';
import { getAxialRotationAngle } from '../lib/orbitalMechanics';
import { useSimulationClock } from '../contexts/SimulationClockContext';

const vertex = `
uniform bool sunlight;
varying vec3 lightDir;
varying vec2 tex;
varying vec3 n, axis, local, point;
void main(){
  // Every planet's parent is translated from the Sun at world origin.
  vec3 toSun = (viewMatrix[3] - modelViewMatrix[3]).xyz;
  lightDir = sunlight && length(toSun) > 0.0001 ? normalize(toSun) : normalize(vec3(-0.878,0.248,0.41));
  tex = uv;
  n = normalize(normalMatrix * normal);
  axis = normalize(normalMatrix * vec3(0.,1.,0.));
  local = position;
  point = mat3(modelViewMatrix) * position / length(modelViewMatrix[0].xyz);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
}`;

// Both shaders use the same view-space light vector and
// intersect the same light ray with the equatorial plane and unit sphere.
const common = `
varying vec2 tex;
varying vec3 n, axis, local, point;
uniform sampler2D bands;
varying vec3 lightDir;
float opacityAt(float r){
  return texture2D(bands,vec2(clamp((r-1.12)/1.39,0.,1.),0.5)).a;
}`;

const surface =
  common +
  `
uniform sampler2D albedo;
uniform int body;
float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noiseAt(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
    mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float turbulence(vec2 p){
  float value=0.,weight=.52;
  for(int i=0;i<5;i++){
    value+=noiseAt(p)*weight;
    p=mat2(1.68,1.19,-1.19,1.68)*p;
    weight*=.51;
  }
  return value;
}
void main(){
  vec3 normalV = normalize(n);
  float cosine = dot(normalV, lightDir);
  float rim = pow(1.-max(normalV.z,0.),3.);
  vec3 color = texture2D(albedo,tex).rgb;
  if(body==0){
    gl_FragColor = vec4(color*vec3(1.65,1.13,.72)+vec3(.5,.23,.05)*rim,1.);
    return;
  }
  float day = smoothstep(-.17,.32,cosine);
  float direct = pow(clamp((cosine+.15)/1.15,0.,1.),.9)*.87 + .135*day;
  if(body==6){
    vec2 gas = vec2(28.*local.x+16.*local.z,620.*tex.y);
    float wave = turbulence(gas*.16);
    float streak = .105*(turbulence(gas+wave*4.)-.5)+.13*(wave-.5)
      +.012*sin(tex.y*790.+wave*6.);
    color = (color-.74)*1.55+.78+streak;
    color *= vec3(1.09,.95,.86);
    float d = dot(axis,lightDir);
    float t = -dot(axis,point)/(abs(d)<.001?.001:d);
    // Sample on both sides of the equator so adjacent fragments have
    // valid texture derivatives. The gap inside the rings is fully clear.
    float radius = length(point+t*lightDir);
    float density = opacityAt(radius);
    float shadow = step(0.,t)*smoothstep(1.12,1.17,radius)*(1.-smoothstep(2.46,2.51,radius));
    direct *= 1.-.63*density*shadow;
  }
  if(body==3){
    vec2 uv = vec2(10.*local.x+3.*local.z,44.*tex.y+5.*local.z);
    float vortex=turbulence(uv*.42);
    float clouds=turbulence(uv+vortex*5.);
    color=mix(color*vec3(.88,1.03,1.27),vec3(1.),.86*smoothstep(.48,.77,clouds));
    color+=vec3(.04,.14,.34)*pow(1.-abs(normalV.z),1.4);
  }
  if(body==2) color = mix(color,vec3(.96,.69,.42),.36);
  vec3 air = body==3 ? vec3(.24,.65,1.) : vec3(.28,.23,.18);
  vec3 lit = color*(.033+direct) + air*rim*(.085+day*.74);
  gl_FragColor = vec4(lit,1.);
}`;

const ring =
  common +
  `
void main(){
  float radius = length(local);
  float density = opacityAt(radius);
  float t = max(0.,-dot(point,lightDir));
  float sun = smoothstep(.965,1.015,length(point+t*lightDir));
  float fine = .04*sin(radius*293.)*(1.-smoothstep(.004,.014,fwidth(radius)));
  vec3 color = mix(vec3(.34,.295,.27),vec3(.95,.765,.62),density)+fine;
  gl_FragColor = vec4(color*(.08+.77*sun),pow(density,.92));
}`;

function Halo() {
  return (
    <mesh>
      <planeGeometry args={[5, 5]} />
      <shaderMaterial
        vertexShader={`varying vec3 local;
        void main(){
          local = position;
          vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
          center.xy+=position.xy*length(modelViewMatrix[0].xyz);
          gl_Position=projectionMatrix*center;
        }`}
        transparent
        depthWrite={false}
        fragmentShader={`varying vec3 local;
        void main(){
          float r = max(length(local.xy)-.99,0.);
          gl_FragColor = vec4(1.,.37,.035,.86*exp(-r*12.)+.36*exp(-r*3.6));
        }`}
      />
    </mesh>
  );
}

export default function Globe({ body, segments, onPick, sunlight }) {
  const spin = useRef();
  const { currentJulianDateRef } = useSimulationClock();
  const [albedo, bands] = useLoader(TextureLoader, [
    body.texturePath,
    '/images/bodies/saturn_ring_line_2k.webp',
  ]);
  const uniforms = useMemo(
    () => ({
      albedo: { value: albedo },
      bands: { value: bands },
      body: { value: body.id },
      sunlight: { value: sunlight },
    }),
    [albedo, bands, body.id, sunlight],
  );
  useFrame(() => {
    spin.current.rotation.y = getAxialRotationAngle(
      body.displayStats.rotationPeriod,
      currentJulianDateRef.current,
    );
  });
  return (
    <>
      {body.isSun && <Halo />}
      <group rotation-z={body.tilt}>
        <mesh ref={spin} scale-y={body.rings ? 0.91 : 1} onClick={onPick}>
          <sphereGeometry args={[1, segments, segments / 2]} />
          <shaderMaterial uniforms={uniforms} vertexShader={vertex} fragmentShader={surface} />
        </mesh>
        {body.rings && (
          <mesh rotation-x={-Math.PI / 2} onClick={onPick}>
            <ringGeometry args={[1.12, ringRadius, 384]} />
            <shaderMaterial
              uniforms={uniforms}
              vertexShader={vertex}
              fragmentShader={ring}
              side={DoubleSide}
              transparent
              depthWrite={false}
            />
          </mesh>
        )}
      </group>
    </>
  );
}
