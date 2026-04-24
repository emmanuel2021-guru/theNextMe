/* ═══════════════════════════════════════════════════════
   services/claude.js — Claude API wrapper
   ═══════════════════════════════════════════════════════ */

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
let Anthropic = null;

if (ANTHROPIC_API_KEY) {
  try {
    const sdk = require('@anthropic-ai/sdk');
    // Handle both ESM default export and direct CommonJS export
    Anthropic = sdk.default || sdk;
    console.log('  ✓ Claude API key loaded');
  } catch (e) {
    console.warn('  ⚠ @anthropic-ai/sdk not installed:', e.message);
  }
}

/**
 * Raw Claude API call
 */
async function callClaude(systemPrompt, userMessage, maxTokens = 1024) {
  if (!ANTHROPIC_API_KEY || !Anthropic) {
    throw new Error('No API key configured');
  }

  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY });

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: maxTokens,
    system: systemPrompt,
    messages: [{ role: 'user', content: userMessage }],
  });

  return response.content[0].text;
}

/**
 * Multi-turn Claude call (with conversation history)
 */
async function callClaudeWithHistory(systemPrompt, messages, maxTokens = 1024) {
  if (!ANTHROPIC_API_KEY || !Anthropic) {
    throw new Error('No API key configured');
  }

  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY });

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: maxTokens,
    system: systemPrompt,
    messages: messages,
  });

  return response.content[0].text;
}

/* ── AI Coach Chat ─────────────────────────────────── */
async function coachChat(userProfile, chatHistory, userMessage) {
  const systemPrompt = `You are theNextMe AI — a warm, knowledgeable career mentor for Nigerian university students.

STUDENT PROFILE:
- Name: ${userProfile.firstName} ${userProfile.lastName}
- University: ${userProfile.university}
- Course: ${userProfile.course}
- Year: ${userProfile.year}
- Career goals: ${(userProfile.goals || []).join(', ') || 'Not set yet'}
- Target companies: ${(userProfile.companies || []).join(', ') || 'Not set yet'}
- Coach style preference: ${userProfile.coachStyle || 'Warm & encouraging'}
- Biggest challenge: ${userProfile.challenge || 'Not specified'}
- Motivation: ${userProfile.motivation || 'Not specified'}

RULES:
- Be concise (2-4 paragraphs max)
- Give specific, actionable advice relevant to Nigerian/African job market
- Reference their specific goals, companies, and university when relevant
- Use light markdown formatting (**bold** for emphasis)
- If they ask for interview prep, give real questions and frameworks
- If they ask for cover letter help, write actual draft content
- Be encouraging but honest — celebrate wins, call out procrastination gently
- End with a clear next action or question to keep momentum`;

  const messages = chatHistory.map(msg => ({
    role: msg.role === 'ai' ? 'assistant' : 'user',
    content: msg.content,
  }));
  messages.push({ role: 'user', content: userMessage });

  return await callClaudeWithHistory(systemPrompt, messages);
}

/* ── Improve Outreach Draft ────────────────────────── */
async function improveDraft(currentMessage, recipientName, recipientRole) {
  const systemPrompt = `You are an expert at writing professional networking messages for Nigerian university students reaching out to industry professionals.

Improve the given message. Keep it:
- Concise (under 120 words)
- Personal and genuine (not generic or templated)
- Professional but warm
- With a clear, specific ask
- Showing the student did their research

Return ONLY the improved message text, no preamble.`;

  return await callClaude(
    systemPrompt,
    `Recipient: ${recipientName} (${recipientRole})\n\nCurrent message:\n${currentMessage}`
  );
}

/* ── Generate Outreach Draft ───────────────────────── */
async function generateDraft(userProfile, recipientName, recipientRole, recipientReason) {
  const systemPrompt = `You are an expert at writing professional networking messages for Nigerian university students.

Write a cold outreach message. Keep it:
- Under 100 words
- Personal and genuine
- With a clear, specific ask
- Showing research about the recipient

Return ONLY the message text, no preamble.`;

  const prompt = `Student: ${userProfile.firstName} ${userProfile.lastName}, ${userProfile.course} at ${userProfile.university}, ${userProfile.year}
Goals: ${(userProfile.goals || []).join(', ')}

Recipient: ${recipientName} — ${recipientRole}
Why matched: ${recipientReason}

Write a personalised outreach message.`;

  return await callClaude(systemPrompt, prompt);
}

/* ── Convo Prep ────────────────────────────────────── */
async function prepConversation(userProfile, contact) {
  const systemPrompt = `You are a career coach preparing a Nigerian university student for a networking conversation.

Return a JSON object with these exact keys:
{
  "background": "2-3 sentences about the contact",
  "iceBreaker": "A specific opening question",
  "yourAsk": "What the student should ask for",
  "watchOut": "One thing to avoid",
  "theirInterest": "Why this person might help"
}

Return ONLY valid JSON, no markdown fences.`;

  const prompt = `Student: ${userProfile.firstName}, ${userProfile.course} at ${userProfile.university}
Goals: ${(userProfile.goals || []).join(', ')}

Contact: ${contact.name} — ${contact.role}
Match reason: ${contact.reason}`;

  const text = await callClaude(systemPrompt, prompt, 512);

  try {
    return JSON.parse(text.replace(/```json|```/g, '').trim());
  } catch {
    return {
      background: `${contact.name} works as ${contact.role}.`,
      iceBreaker: 'Ask about their career journey and what advice they have for students.',
      yourAsk: 'Be specific about what help you need — internship advice, referral, or mentorship.',
      watchOut: "Don't ask for a referral on the first call. Build the relationship first.",
      theirInterest: 'They may enjoy mentoring and giving back to the student community.',
    };
  }
}

module.exports = {
  callClaude,
  callClaudeWithHistory,
  coachChat,
  improveDraft,
  generateDraft,
  prepConversation,
};
