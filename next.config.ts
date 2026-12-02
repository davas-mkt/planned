import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Em `npm run dev`, o Next 16 recusa conexões vindas de outro endereço que não
  // o localhost, e a página fica presa em "Carregando…". Libera a rede local
  // para testar no celular pelo IP (ex.: http://192.168.0.8:3000).
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*", "*.local"],
  // O botão "N" do Next cobria o "Início" da barra do celular. Erros continuam aparecendo.
  devIndicators: false,
};

export default nextConfig;
