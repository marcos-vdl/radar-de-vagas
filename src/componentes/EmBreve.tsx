export function EmBreve({ titulo, texto, etapa }: { titulo: string; texto: string; etapa: number }) {
  return (
    <section className="em-breve">
      <h1>{titulo}</h1>
      <p>{texto}</p>
      <p className="etiqueta">Chega na etapa {etapa}</p>
    </section>
  );
}
