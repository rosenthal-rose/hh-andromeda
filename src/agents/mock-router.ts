export type MockAgent = "orchestrator" | "accounts" | "billing" | "general";

export type MockReply = {
  agent: MockAgent;
  text: string;
};

/**
 * Deterministic demo router. It deliberately makes no model/API calls.
 * Replace this boundary with an Eve Client call once a model provider is configured.
 */
export function answerWithMockAgent(input: string): MockReply {
  const message = input.trim().toLowerCase();

  if (/\b(login|log in|session|sign.?in|cuenta|sesión|sesion|perfil)\b/.test(message)) {
    return {
      agent: "accounts",
      text: [
        "🧪 **Mock · Agente de cuentas**",
        "Puedo ayudarte con inicio de sesión y sesiones.",
        "En esta demo no consulto ni modifico Supabase. Prueba /login y /status para las operaciones reales que ya existen.",
      ].join("\n"),
    };
  }

  if (/\b(credit|credits|billing|payment|invoice|cobro|crédito|creditos|créditos|pago|factura|precio)\b/.test(message)) {
    return {
      agent: "billing",
      text: [
        "🧪 **Mock · Agente de créditos y facturación**",
        "Este especialista está en modo demostración: no consulta saldos ni procesa pagos.",
        "Usa /status para ver los créditos reales de tu cuenta.",
      ].join("\n"),
    };
  }

  if (/\b(help|ayuda|comandos|qué puedes hacer|que puedes hacer)\b/.test(message)) {
    return {
      agent: "orchestrator",
      text: [
        "Soy Andromeda en modo mock.",
        "Puedo demostrar el enrutamiento entre especialistas, pero todavía no genero respuestas con un LLM.",
        "Comandos disponibles: /start, /login, /status, /help.",
        "Escribe sobre cuenta, sesión, créditos o cualquier otro tema para probar el enrutamiento.",
      ].join("\n"),
    };
  }

  return {
    agent: "general",
    text: [
      "🧪 **Mock · Agente general**",
      "Recibí tu mensaje y el orquestador lo asignó al agente general.",
      "Esta respuesta es fija y determinista; todavía no hay un modelo de IA conectado.",
      "Cuando configuremos un proveedor compatible con Eve, este agente podrá responder de forma generativa.",
    ].join("\n"),
  };
}
