// Charging-pad beacon in robot-local coordinates. Coefficients and power draws
// are normalized game parameters. Only thresholded observations reach the gates.
export function sensorWatts(mode) {
  if (mode === 'magnetic') return 0.08;
  if (mode === 'optical') return 0.18;
  return 0;
}

export function padSensors(mode, ahead, side, reserveFraction = 1) {
  let leftSignal, rightSignal;
  if (mode === 'magnetic') {
    // Two lateral pickups sample a short-range field. Front and back alias.
    const strength = Math.max(0, Math.min(1, reserveFraction));
    const field = offset => strength * (1 + ahead ** 2 + (side - offset) ** 2) ** -1.5;
    leftSignal = field(0.3);
    rightSignal = field(-0.3);
  } else if (mode === 'optical') {
    // An elevated lamp illuminates angled receivers. Their rear faces are blind.
    const squaredRange = 0.25 + ahead ** 2 + side ** 2;
    const attenuation = squaredRange ** -1.5;
    leftSignal = Math.max(0, 0.7 * ahead + 0.7 * side + 0.16) * attenuation;
    rightSignal = Math.max(0, 0.7 * ahead - 0.7 * side + 0.16) * attenuation;
  } else {
    throw new RangeError('Unknown charging-pad sensor mode');
  }
  return {
    left: leftSignal > 0.08,
    right: rightSignal > 0.08,
    near: Math.max(leftSignal, rightSignal) > 0.42,
    watts: sensorWatts(mode),
  };
}

export const beaconMode=bot=>bot.beacon>=1.25?'magnetic':bot.beacon>=.75?'optical':null
