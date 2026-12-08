// qrcode (MIT) için yalnız kullanılan işlevin tip bildirimi.
declare module 'qrcode' {
  const QRCode: {
    toDataURL(text: string, options?: { width?: number; margin?: number }): Promise<string>;
  };
  export default QRCode;
}
