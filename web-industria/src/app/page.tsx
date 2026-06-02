import { redirect } from 'next/navigation';

export default function Home() {
  // Se alguém acessar a raiz, joga direto pro Dashboard (que lá dentro tem o leão de chácara)
  redirect('/dashboard');
}