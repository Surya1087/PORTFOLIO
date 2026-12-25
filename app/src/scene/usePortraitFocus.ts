import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'

// The portrait is opaque. Its offscreen alpha channel stores the circle of
// confusion, so the surface and the animated pupils share the same focal plane.
const lens = `
  varying vec2 vUv;
  uniform sampler2D frame;
  uniform vec2 texel;
  uniform float maxRadius;

  vec3 resolveLens() {
    vec4 center = textureLod(frame, vUv, 0.);
    float r = center.a * maxRadius;
    if (r < .35) return center.rgb;
    // A disk of mip-filtered samples keeps the cost fixed even on a large crop.
    float lod = max(0., log2(max(1., r * .55)));
    vec3 color = textureLod(frame, vUv, lod).rgb;
    float total = 1.;
    vec2 dir = vec2(1., 0.);
    for (int i = 0; i < 12; ++i) {
      float radial = sqrt((float(i) + 1.) / 13.);
      vec2 uv = vUv + texel * dir * (r * radial);
      vec4 sampleColor = textureLod(frame, uv, lod);
      // A crisp feature should not smear across a defocused surface behind it.
      float weight = smoothstep(-.75, .75, sampleColor.a * maxRadius - r * radial);
      color += weight * sampleColor.rgb;
      total += weight;
      dir = mat2(-.737369, .675490, -.675490, -.737369) * dir;
    }
    return mix(center.rgb, color / total, smoothstep(.35, 1.2, r));
  }
  void main() {
    gl_FragColor = vec4(resolveLens(), 1.);
    #include <colorspace_fragment>
  }
`

export function usePortraitFocus() {
  const pass = useMemo(() => {
    const target = new T.WebGLRenderTarget(1, 1, {
      colorSpace: T.SRGBColorSpace,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    })
    const uniforms = {
      frame: { value: target.texture },
      texel: { value: new T.Vector2() },
      maxRadius: { value: 0 },
    }
    const material = new T.ShaderMaterial({
      uniforms, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: lens,
    })
    return {
      target, uniforms, material, primed: false, quad: new FullScreenQuad(material),
      background: new T.Color('#a7af92'),
      // X is focal offset in model units, Y is the half-width of the sharp
      // region, Z is the maximum lens radius as a fraction of viewport height.
      settings: new T.Vector3(),
    }
  }, [])

  useEffect(() => () => {
    pass.target.dispose()
    pass.quad.dispose()
    pass.material.dispose()
  }, [pass])

  useFrame(({ gl, scene, camera, size, invalidate }) => {
    const { target, uniforms, settings } = pass
    // Run the lens once behind the loading screen. Otherwise the first
    // swipe must allocate the target and compile both shader variants.
    if (pass.primed && settings.z === 0) {
      gl.render(scene, camera)
      return
    }
    const density = Math.min(gl.getPixelRatio(), 1600 / Math.max(size.width, size.height))
    const w = Math.max(1, Math.round(size.width * density))
    const h = Math.max(1, Math.round(size.height * density))
    if (target.width !== w || target.height !== h) target.setSize(w, h)
    uniforms.texel.value.set(1 / w, 1 / h)
    uniforms.maxRadius.value = settings.z * h
    const background = scene.background
    const previous = gl.getRenderTarget()
    gl.setRenderTarget(target)
    scene.background = pass.background
    gl.render(scene, camera)
    scene.background = background
    gl.setRenderTarget(previous)
    pass.quad.render(gl)
    if (!pass.primed) {
      pass.primed = true
      invalidate()
    }
  }, 1)
  return pass.settings
}
