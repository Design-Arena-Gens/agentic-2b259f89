import OpenAI from 'openai';
import type { Campaign, Lead } from '@prisma/client';

const openAiKey = process.env.OPENAI_API_KEY;

let openAiClient: OpenAI | null = null;

function getClient() {
  if (!openAiKey) {
    throw new Error('OPENAI_API_KEY is not configured.');
  }
  if (!openAiClient) {
    openAiClient = new OpenAI({ apiKey: openAiKey });
  }
  return openAiClient;
}

export type GeneratedEmail = {
  subject: string;
  body: string;
  callToAction?: string;
  tone?: string;
};

export async function generatePersonalizedEmail(params: {
  lead: Lead;
  campaign: Campaign;
  stage?: number;
}) {
  const { lead, campaign, stage = 1 } = params;
  const client = getClient();

  const systemPrompt = `You are an expert outbound sales SDR crafting concise, high-converting cold outreach emails. You write natural, human emails in plain language. Personalize deeply using the provided lead context. Keep emails under 130 words. Use a short, curiosity-driven subject line (max 6 words). Add natural compliments and relevance. End with a single low-friction call-to-action, such as a quick intro call. Never sound robotic or like a template.`;

  const followUpInstruction =
    stage > 1
      ? `This is follow-up email number ${stage}. Reference the prior outreach politely. Keep it shorter than the first email.`
      : 'This is the first touch. Focus on value discovery.';

  const campaignPrompt = campaign.personalizePrompt
    ? `Campaign focus:\n${campaign.personalizePrompt}`
    : 'Campaign focus: help the lead achieve results through strategic partnership.';

  const leadContext = [
    lead.name ? `Name: ${lead.name}` : null,
    `Email: ${lead.email}`,
    lead.company ? `Company: ${lead.company}` : null,
    lead.niche ? `Niche: ${lead.niche}` : null,
    lead.website ? `Website: ${lead.website}` : null,
    lead.tags ? `Tags: ${JSON.stringify(lead.tags)}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const userPrompt = `
Compose a personalized outreach email.

${campaignPrompt}

Lead details:
${leadContext}

${followUpInstruction}

Return JSON with keys: subject, body. The body should be HTML with simple <p> tags, no inline CSS.`;

  const completion = await client.responses.create({
    model: 'gpt-4.1-mini',
    input: [
      {
        role: 'system',
        content: systemPrompt,
      },
      {
        role: 'user',
        content: `${userPrompt}\n\nRespond with STRICT JSON matching {"subject": "...", "body": "..."}.`,
      },
    ],
  });

  const outputText = completion.output_text?.[0];
  if (!outputText) {
    throw new Error('OpenAI response missing content.');
  }

  const parsed = JSON.parse(outputText) as GeneratedEmail;

  return parsed;
}
