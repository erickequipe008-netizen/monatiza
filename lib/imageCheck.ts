/** Largura mínima recomendada pelo Google (Notícias/Discover) para a imagem da matéria. */
export const MIN_COVER_WIDTH = 1200;

/** Mede a imagem escolhida e devolve um aviso se ela for pequena demais para o Google. */
export function coverWarning(file: File): Promise<string> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(
        img.naturalWidth < MIN_COVER_WIDTH
          ? `Imagem pequena (${img.naturalWidth}×${img.naturalHeight}). O Google recomenda pelo menos ${MIN_COVER_WIDTH} px de largura para mostrar a foto ao lado da notícia.`
          : ""
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve("");
    };
    img.src = url;
  });
}
