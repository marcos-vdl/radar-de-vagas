export function Configurar() {
  return (
    <section className="em-breve">
      <h1>Falta configurar o Supabase</h1>
      <p>
        Copie o arquivo <code>.env.example</code> para <code>.env.local</code>, preencha a URL e a chave pública do seu
        projeto e rode <code>npm run dev</code> de novo. No GitHub, cadastre os mesmos valores em
        Settings › Secrets and variables › Actions.
      </p>
    </section>
  );
}
