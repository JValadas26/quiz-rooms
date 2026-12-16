/* Third-party code bundled into public/vendor.js with `npm run build:vendor`. */
import "./avatar.js";
import qrcode from "qrcode-generator";

/* QR code as an SVG string, for joining a room from a phone. */
window.QZQR = (text) => {
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
};
