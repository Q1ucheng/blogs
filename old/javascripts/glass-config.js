// LiquidGlass settings. Change the values below, then run python build.py.
// The same defaults are used for all components; each component may override them.
const defaults = {
  blurAmount: 0,       // 0 = sharp, 1 = maximum blur
  refraction: 0.69,   // strength of lens refraction
  chromAberration: 0.05,
  edgeHighlight: 0.05,
  specular: 0,
  fresnel: 1,
  distortion: 0,
  cornerRadius: 65,   // CSS pixels
  zRadius: 40,        // bevel depth in CSS pixels
  opacity: 1,         // 0 = transparent, 1 = opaque effect
  brightness: 0,      // -0.5 to 0.5
  saturation: 0,      // -1 to 1
  tintStrength: 0,
  shadowOpacity: 0.3,
  shadowSpread: 10,
  shadowOffsetY: 1,
  floating: false,
  button: false,
  bevelMode: 0        // 0 = biconvex, 1 = dome
};

// Component overrides. Omitted properties use defaults above.
export const GLASS = {
  search:  {...defaults, cornerRadius:28, blurAmount:.3, button:true},
  sidebar: {...defaults, cornerRadius:0, blurAmount:.3},
  slider:  {...defaults, cornerRadius:10, blurAmount:.22, refraction:.6, shadowOpacity:.12},
  dialog:  {...defaults, cornerRadius:22, blurAmount:.4, shadowOpacity:.25},
  code:    {...defaults, cornerRadius:12, blurAmount:.2, refraction:.55, shadowOpacity:.15}
};
