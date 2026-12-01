import qrcodeGenerator from 'qrcode-generator';

const getQrFactory = () => {
  if (typeof qrcodeGenerator === 'function') {
    return qrcodeGenerator;
  }
  const maybeDefault = (qrcodeGenerator as unknown as { default: typeof qrcodeGenerator }).default;
  if (typeof maybeDefault === 'function') {
    return maybeDefault;
  }
  return qrcodeGenerator;
};

export interface QrSvgPathResult {
  readonly size: number;
  readonly d: string;
}

/**
 * Tính kích thước SVG và chuỗi lệnh path `d` cho mã QR (mức sửa lỗi 'M', viền tĩnh 4 module mỗi phía).
 */
export function buildQrSvgPath(text: string): QrSvgPathResult {
  const factory = getQrFactory();
  const qr = factory(0, 'M');
  qr.addData(text);
  qr.make();

  const moduleCount = qr.getModuleCount();
  const margin = 4;
  const size = moduleCount + margin * 2;
  const pathSegments: string[] = [];

  for (let row = 0; row < moduleCount; row += 1) {
    let col = 0;
    while (col < moduleCount) {
      if (qr.isDark(row, col)) {
        const startCol = col;
        while (col < moduleCount && qr.isDark(row, col)) {
          col += 1;
        }
        const length = col - startCol;
        const x = startCol + margin;
        const y = row + margin;
        pathSegments.push(`M${x} ${y}h${length}v1h-${length}z`);
      } else {
        col += 1;
      }
    }
  }

  return {
    size,
    d: pathSegments.join(''),
  };
}
