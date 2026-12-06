/** pdfmake 0.3 tarayıcı derlemesi için asgari tip bildirimi (paket kendi tiplerini içermez). */
declare module "pdfmake/build/pdfmake" {
  interface PdfDocument {
    download(fileName?: string): Promise<void>;
    open(): Promise<void>;
  }
  const pdfMake: {
    addVirtualFileSystem(vfs: Record<string, string>): void;
    createPdf(definition: object): PdfDocument;
  };
  export default pdfMake;
}

declare module "pdfmake/build/vfs_fonts" {
  const vfs: Record<string, string>;
  export default vfs;
}
