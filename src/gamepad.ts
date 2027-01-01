type Pad = Pick<Gamepad, 'axes' | 'buttons'>;

// Standard mapping uses the same button positions across controller brands.
export const padKeys = ({ buttons, axes }: Pad) => {
  const keys = new Set<string>();
  const [x, y] = axes;

  // Pause wins if multiple buttons go down in the same frame.
  if (buttons[9]?.pressed) keys.add('PadPause');
  if (buttons[0]?.pressed) keys.add('PadJump');
  if (buttons[1]?.pressed || buttons[13]?.pressed || y > 0.7) keys.add('PadDive');
  if (buttons[14]?.pressed || x < -0.5) keys.add('PadLeft');
  if (buttons[15]?.pressed || x > 0.5) keys.add('PadRight');
  if (buttons[2]?.pressed) keys.add('PadRestart');
  if (buttons[3]?.pressed) keys.add('PadQuit');
  if (buttons[4]?.pressed) keys.add('PadSound');
  if (buttons[5]?.pressed) keys.add('PadMusic');

  return keys;
};

let blocked = false;

export const readPad = () => {
  if (blocked || !navigator.getGamepads) return null;

  try {
    const pad = navigator.getGamepads().find((pad) => {
      return pad?.connected && pad.mapping === 'standard';
    });

    return pad ? padKeys(pad) : null;
  } catch {
    // An embedding page can disable the Gamepad API via Permissions Policy.
    blocked = true;

    return null;
  }
};
