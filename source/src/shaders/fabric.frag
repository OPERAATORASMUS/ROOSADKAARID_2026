precision highp float;

uniform sampler2D uInk;
uniform sampler2D uCuts;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uTime;
uniform float uEntrance;
uniform float uMotion;
uniform float uPrintStrength;
uniform float uThemeGlitch;
uniform vec4 uThemeBounds;
varying vec2 vUv;

float bayer4(vec2 position) {
  vec2 p = mod(floor(position), 4.0);
  vec4 row;
  if (p.y < 1.0) row = vec4(0.0, 8.0, 2.0, 10.0);
  else if (p.y < 2.0) row = vec4(12.0, 4.0, 14.0, 6.0);
  else if (p.y < 3.0) row = vec4(3.0, 11.0, 1.0, 9.0);
  else row = vec4(15.0, 7.0, 13.0, 5.0);
  float value = p.x < 1.0 ? row.x : p.x < 2.0 ? row.y : p.x < 3.0 ? row.z : row.w;
  return (value + 0.5) / 16.0;
}

float grid(vec2 p) {
  vec2 distanceToLine = abs(fract(p - 0.5) - 0.5) / max(fwidth(p), vec2(0.001));
  return 1.0 - min(min(distanceToLine.x, distanceToLine.y), 1.0);
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / uResolution.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  float time = uTime * 0.13;
  vec3 black = vec3(0.047, 0.035, 0.055);
  vec3 pink = vec3(1.0, 0.105, 0.52);
  vec3 blue = vec3(0.12, 0.20, 0.92);
  vec3 orange = vec3(1.0, 0.37, 0.12);

  // The same relief bends the textile, its scanlines, and the printed letters.
  float relief = sin(p.x * 3.9 + p.y * 3.0 + time) * 0.13;
  relief += sin(p.x * 8.5 - p.y * 5.0 - time * 0.7) * 0.06;
  relief += sin(p.x * 15.0 + p.y * 6.0) * 0.018;
  relief += sin((p.x - uPointer.x * aspect) * 3.0) * 0.012 * uMotion;
  float flow = uv.y + relief * 0.65;
  float fold = pow(0.5 + 0.5 * sin(p.x * 5.2 + p.y * 4.0 + relief * 13.0), 2.5);
  float threshold = bayer4(gl_FragCoord.xy / 1.5);
  float shade = floor(clamp(fold * 0.9 + threshold * 0.25, 0.0, 1.0) * 5.0) / 5.0;

  float lowerEdge = 0.10 + sin(p.x * 2.5 + 0.7) * 0.10;
  float upperEdge = 0.93 - uv.x * 0.13 + sin(p.x * 4.0) * 0.035;
  float fabric = smoothstep(lowerEdge - 0.025, lowerEdge + 0.035, uv.y);
  fabric *= 1.0 - smoothstep(upperEdge - 0.035, upperEdge + 0.015, uv.y);
  float lines = smoothstep(0.19, 0.73, 0.5 + 0.5 * sin(flow * uResolution.y * 1.85));
  float stitches = step(0.965, fract(p.x * 105.0 + relief));
  vec3 textile = mix(vec3(0.13, 0.018, 0.13), pink, shade * 0.86 + 0.08);
  textile *= 0.15 + lines * 0.85;
  textile += stitches * pink * 0.05;
  float rightShade = 1.0 - smoothstep(0.73, 1.0, uv.x) * 0.80;
  vec3 color = mix(black, textile * rightShade, fabric * 0.95);

  float depth = max(0.025, 0.43 - uv.y);
  vec2 floorUV = vec2((uv.x - 0.49) / depth * aspect, 1.0 / depth);
  float floorMask = (1.0 - smoothstep(0.29, 0.43, uv.y)) * (1.0 - fabric * 0.70);
  color += vec3(0.16, 0.17, 0.30) * grid(floorUV * vec2(1.1, 0.42)) * floorMask * 0.42;

  float blade = 0.19 + uv.x * 0.51 + sin(uv.x * 18.0) * 0.002;
  float bladeDistance = abs(uv.y - blade);
  float opening = 0.002 + pow(sin(uv.x * 3.14159), 2.0) * 0.003 + (1.0 - uEntrance) * 0.15;
  float slit = 1.0 - smoothstep(opening, opening + 0.003, bladeDistance);
  slit *= smoothstep(0.025, 0.11, uv.x) * (1.0 - smoothstep(0.91, 0.99, uv.x));
  float brush = texture2D(uCuts, uv).r * uMotion;
  float cut = max(slit, smoothstep(0.025, 0.90, brush));

  float underRelief = sin(p.x * 9.0 + p.y * 7.0 - time * 0.8) * 0.06;
  float underLines = smoothstep(0.25, 0.68, 0.5 + 0.5 * sin((uv.y + underRelief) * uResolution.y * 1.5));
  vec3 under = blue * (0.18 + underLines * 0.82);
  float underPrint = step(0.91, fract((p.x + p.y * 0.8 + underRelief) * 9.0));
  under = mix(under, orange, underPrint * 0.85);
  color = mix(color, under, cut);
  float edge = (1.0 - smoothstep(opening + 0.002, opening + 0.0038, bladeDistance)) - slit;
  color += orange * max(edge, 0.0) * 0.9 * fabric;

  float strip = floor(uv.y * 23.0);
  float stripOffset = sin(strip * 21.31) * 0.10 * pow(1.0 - uEntrance, 2.0);
  vec2 inkUV = uv + vec2(relief * 0.007 + stripOffset + cut * 0.011, relief * 0.004);
  // Cut only the GLITCH lettering into displaced strips; leave the cloth and other text intact.
  vec2 printUV = inkUV;
  float channelShift = 0.003 * cut;
  if (uThemeGlitch * uMotion > 0.0) {
    float themeMask = step(uThemeBounds.x, inkUV.x) * step(inkUV.x, uThemeBounds.z);
    themeMask *= step(uThemeBounds.y, inkUV.y) * step(inkUV.y, uThemeBounds.w);
    float phase = floor(uTime * 6.5);
    float band = floor((inkUV.y - uThemeBounds.y) * uResolution.y / 6.0);
    printUV.x += sin(band * 21.31 + phase * 7.13) * 8.0 * themeMask / uResolution.x;
    channelShift += 5.0 * themeMask / uResolution.x;
  }
  vec2 channelOffset = vec2(channelShift, 0.0);
  vec4 ink = texture2D(uInk, printUV);
  vec4 redInk = texture2D(uInk, printUV + channelOffset);
  vec4 blueInk = texture2D(uInk, printUV - channelOffset);
  vec3 printColor = ink.rgb * (0.91 + shade * 0.09 - lines * 0.07);
  color = mix(color, printColor, ink.a * uPrintStrength);
  color += vec3(0.37, 0.01, 0.09) * max(redInk.a - ink.a, 0.0) * uPrintStrength;
  color += vec3(0.02, 0.08, 0.50) * max(blueInk.a - ink.a, 0.0) * uPrintStrength;

  float grain = (threshold - 0.5) * 0.025;
  color += grain;
  gl_FragColor = vec4(max(color, vec3(0.0)), 1.0);
}
