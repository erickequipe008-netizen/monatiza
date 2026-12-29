/** Áreas do site com login próprio: para onde cada pessoa volta depois de criar a senha. */
export const RECOVER_AREAS = {
  colunista: { page: "/login/redefinir", ask: "/login/reset", login: "/login" },
  app: { page: "/painel/redefinir", ask: "/painel/recuperar", login: "/painel/login" },
  escola: { page: "/aluno/redefinir", ask: "/aluno/recuperar", login: "/aluno/entrar" },
} as const;

export type RecoverArea = keyof typeof RECOVER_AREAS;

export const MIN_PASSWORD = 6;
export const RECOVER_MINUTES = 60;
