// LiquidGlass settings. Change the values below, then run python build.py.
// The same defaults are used for all components; each component may override them.
const defaults = {
  blurAmount: 0, refraction: 0.69, chromAberration: 0.15,
  edgeHighlight: 0.5, specular: 0.1, fresnel: 1.6,
  distortion: 0, cornerRadius: 45, zRadius: 45, opacity: 1,
  saturation: 0.06, brightness: 0.06, shadowOpacity: 0.25,
  shadowSpread: 10, shadowOffsetY: 1, tintStrength: 0,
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
