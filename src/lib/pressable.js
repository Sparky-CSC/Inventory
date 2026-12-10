/**
 * Keyboard support for a clickable card or table row: Tab reaches it, and
 * Enter or Space does what a click does. Keys pressed on a button inside it
 * are left to that button. Use as <TableRow {...pressable} onClick={...}>.
 */
export const pressable = {
  tabIndex: 0,
  onKeyDown: (e) => {
    if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    e.currentTarget.click();
  },
};
