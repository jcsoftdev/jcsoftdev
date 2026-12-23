export const CAMERA_DISTANCE = 4.2;

export const OPTICS = `
const float CAMERA = ${CAMERA_DISTANCE.toFixed(1)};
const float EXPOSURE = 1.35;
float discScale() { return 1.0 / sqrt(CAMERA * CAMERA - 1.0); }
vec3 rayThrough(vec2 disc) { return normalize(vec3(disc * discScale(), -1.0)); }
vec2 toDisc(vec3 point) { return point.xy / (CAMERA - point.z) / discScale(); }
vec3 develop(vec3 light) { return pow(1.0 - exp(-light * EXPOSURE), vec3(1.0 / 2.2)); }
`;
