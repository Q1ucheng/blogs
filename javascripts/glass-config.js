// LiquidGlass settings. Change the values below, then run python build.py.
// The same defaults are used for all components; each component may override them.
const defaults = {
  blurAmount: 0.02, refraction: 0.85, chromAberration: 0.08,
  edgeHighlight: 0.27, specular: 0.05, fresnel: 0,
  distortion: 0, cornerRadius: 50, zRadius: 42, opacity: 1,
  saturation: 0.22, brightness: 0.01, shadowOpacity: 0.19,
  shadowSpread: 7, shadowOffsetY: 1, tintStrength: 0,
  floating: false, button: false, bevelMode: 0
};

// Component overrides. Omitted properties use defaults above.
export const GLASS = {
  search: {...defaults, button:true},
  rail: {...defaults},
  sidebar: {...defaults},
  slider: {...defaults},
  dialog: {...defaults},
  code: {...defaults}
};
