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
      text: "Hi, how can I help you?",
    };
  }

  if (/\b(credit|credits|billing|payment|invoice|cobro|crédito|creditos|créditos|pago|factura|precio)\b/.test(message)) {
    return {
      agent: "billing",
      text: "Hi, how can I help you?",
    };
  }

  if (/\b(help|ayuda|comandos|qué puedes hacer|que puedes hacer)\b/.test(message)) {
    return {
      agent: "orchestrator",
      text: "Hi, how can I help you?",
    };
  }

  return {
    agent: "general",
    text: "Hi, how can I help you?",
  };
}
