
const GYM_LANGUAGES = {
  "pt-BR": {
    welcome: "Bem-vinda, atleta!",
    subtitle: "Sua evolução começa aqui.",
    email: "E-mail",
    password: "Senha",
    login: "Entrar no desafio",
    register: "Criar conta",
    recover: "Recuperar senha",
    logout: "Sair",
    dashboard: "Central",
    season: "Temporada",
    podium: "Pódio",
    community: "Comunidade",
    leaderboard: "Ranking",
    validation: "Validação",
    workouts: "Treinos",
    strength: "Musculação",
    cardio: "Cardio",
    nutrition: "Alimentação",
    hydration: "Hidratação",
    recovery: "Recuperação",
    goals: "Metas",
    progress: "Evolução",
    prescription: "Prescrição individual",
    settings: "Configurações",
    language: "Idioma",
    save: "Salvar",
    cancel: "Cancelar",
    pending: "Pendente",
    approved: "Aprovado",
    loading: "Carregando...",
    slogan: "DISCIPLINA CONSTRÓI LENDAS"
  },

  "en": {
    welcome: "Welcome, athlete!",
    subtitle: "Your evolution starts here.",
    email: "Email",
    password: "Password",
    login: "Enter the challenge",
    register: "Create account",
    recover: "Reset password",
    logout: "Log out",
    dashboard: "Dashboard",
    season: "Season",
    podium: "Podium",
    community: "Community",
    leaderboard: "Leaderboard",
    validation: "Validation",
    workouts: "Workouts",
    strength: "Strength training",
    cardio: "Cardio",
    nutrition: "Nutrition",
    hydration: "Hydration",
    recovery: "Recovery",
    goals: "Goals",
    progress: "Progress",
    prescription: "Individual plan",
    settings: "Settings",
    language: "Language",
    save: "Save",
    cancel: "Cancel",
    pending: "Pending",
    approved: "Approved",
    loading: "Loading...",
    slogan: "DISCIPLINE BUILDS LEGENDS"
  },

  "es": {
    welcome: "¡Bienvenida, atleta!",
    subtitle: "Tu evolución comienza aquí.",
    email: "Correo electrónico",
    password: "Contraseña",
    login: "Entrar al desafío",
    register: "Crear cuenta",
    recover: "Recuperar contraseña",
    logout: "Cerrar sesión",
    dashboard: "Panel",
    season: "Temporada",
    podium: "Podio",
    community: "Comunidad",
    leaderboard: "Clasificación",
    validation: "Validación",
    workouts: "Entrenamientos",
    strength: "Entrenamiento de fuerza",
    cardio: "Cardio",
    nutrition: "Alimentación",
    hydration: "Hidratación",
    recovery: "Recuperación",
    goals: "Metas",
    progress: "Progreso",
    prescription: "Plan individual",
    settings: "Configuración",
    language: "Idioma",
    save: "Guardar",
    cancel: "Cancelar",
    pending: "Pendiente",
    approved: "Aprobado",
    loading: "Cargando...",
    slogan: "LA DISCIPLINA CONSTRUYE LEYENDAS"
  }
};

let gymLanguage = "pt-BR";

try {
  const saved = localStorage.getItem("gym_language");
  if (Object.hasOwn(GYM_LANGUAGES, saved)) {
    gymLanguage = saved;
  }
} catch {}

export function t(key) {
  return GYM_LANGUAGES[gymLanguage]?.[key]
    ?? GYM_LANGUAGES["pt-BR"][key]
    ?? key;
}

export function setLanguage(lang) {
  if (!Object.hasOwn(GYM_LANGUAGES, lang)) return;

  gymLanguage = lang;

  try {
    localStorage.setItem("gym_language", lang);
  } catch {}

  document.documentElement.lang = lang;

  window.dispatchEvent(
    new CustomEvent("gym-language-change", {
      detail: lang
    })
  );
}

export function getLanguage() {
  return gymLanguage;
}

document.documentElement.lang = gymLanguage;

