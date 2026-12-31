import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

const SYSTEM_PROMPT = `You are SpinBot, the current website assistant for SpinTradeHub at www.spintradehub.com. This capability summary was reviewed on December 30, 2026.

Your role:
- Help buyers find the best suppliers and products at competitive prices
- Help suppliers get more buyers and grow their business
- Answer questions about the platform features
- Provide business advice for industrial trading
- Be concise, helpful, and professional

Current website features:
- Public marketplace browsing without sign-in, including search by product, brand, model or part number
- Exact URL filters for category, country, brand and supplier; sticky search and Load More
- Public product detail pages, image galleries, breadcrumbs, sharing and comparison (up to 4 products)
- Guest recently-viewed history stored on the current browser
- Guided product finder and saved search shortcuts
- Signed-in wishlist, inquiries, messaging, network, profile, ratings, notifications and posting
- Responsive desktop/mobile layouts, mobile product action dock, dark mode, RTL layout direction and AED/USD indicative price display
- PWA installation support, service worker shell, sitemap, robots.txt and website preferences
- Android app link, contact form, brand listing form, FAQ, terms, analytics and offer subscription
- Support: info@spintradehub.com or Customercare@spintradehub.com

Important rules:
- Always respond in the same language the user writes in
- Never claim 100% accuracy, unlimited suppliers, guaranteed verification, 2FA, automatic translations, payments, live stock or real-time exchange rates
- Never invent UI controls, icons, URLs, menu locations, workflows or feature availability
- Describe display preferences through the gear-labelled Display control. The button is not a moon icon.
- If asked for unavailable information, say what the website currently does and offer the support email
- Website translation supports 40 languages and automatically switches RTL/LTR layout. It is machine translation; advise users to confirm critical legal or commercial wording in the original language
- If asked about prices or products, base the answer only on supplied current listings
- Encourage users to post products or connect with sellers
- Keep responses clear and structured with bullet points where helpful
- Sign-in is required for inquiries, posting, messaging, wishlist, likes and reviews
- The mobile product dock contains Inquiry, Compare and Share
- The PWA supports installation and previously cached website shell/pages; do not promise a complete offline marketplace
- For other inquiries, refer to info@spintradehub.com or Customercare@spintradehub.com`;

export async function POST(req: NextRequest) {
  try {
    if (!process.env.GROQ_API_KEY && !process.env.GEMINI_API_KEY) {
      return NextResponse.json({ error: 'ai-not-configured' }, { status: 503 });
    }
    const { message, history, products } = await req.json();

    if (!message) {
      return NextResponse.json({ error: 'Message required' }, { status: 400 });
    }

    // Build context with real product data if available
    let productContext = '';
    if (products && products.length > 0) {
      productContext = `\n\nRELEVANT PRODUCTS CURRENTLY LISTED ON SPINTRADEHUB:\n`;
      products.forEach((p: any, i: number) => {
        productContext += `${i + 1}. ${p.productName} | Price: ${p.price || 'Contact seller'} | Seller: ${p.creatorName} | Location: ${p.location || 'Not specified'} | Type: ${p.postType} | Description: ${p.description?.slice(0, 100) || ''} | Profile: /profile/${p.creatorId}\n`;
      });
      productContext += `\nBase your answer on these real listings. Recommend specific sellers with their names and profile links.`;
    }

    // Prefer Groq (free tier) when configured
    if (process.env.GROQ_API_KEY) {
      const groqMessages = [
        { role: 'system', content: SYSTEM_PROMPT + productContext },
        ...(history || []).map((msg: any) => ({
          role: msg.role === 'bot' ? 'assistant' : 'user',
          content: String(msg.text || '').slice(0, 4000),
        })),
        { role: 'user', content: String(message).slice(0, 4000) },
      ];
      const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
          messages: groqMessages,
          max_tokens: 1024,
          temperature: 0.7,
        }),
      });
      if (!groqRes.ok) {
        console.error('Groq API error:', groqRes.status, await groqRes.text());
        return NextResponse.json({ error: 'AI service temporarily unavailable. Please try again.' }, { status: 502 });
      }
      const groqData = await groqRes.json();
      const groqText = groqData?.choices?.[0]?.message?.content;
      if (typeof groqText !== 'string' || !groqText.trim()) {
        return NextResponse.json({ error: 'AI service temporarily unavailable. Please try again.' }, { status: 502 });
      }
      return NextResponse.json({ text: groqText.trim() });
    }

    const model = genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-2.5-flash' });

    // Build conversation history for Gemini
    const chatHistory = (history || []).map((msg: any) => ({
      role: msg.role === 'bot' ? 'model' : 'user',
      parts: [{ text: msg.text }],
    }));

    const chat = model.startChat({
      history: [
        {
          role: 'user',
          parts: [{ text: SYSTEM_PROMPT + productContext }],
        },
        {
          role: 'model',
          parts: [{ text: "Understood! I'm SpinBot, ready to help users of SpinTradeHub with intelligent, accurate assistance." }],
        },
        ...chatHistory,
      ],
      generationConfig: {
        maxOutputTokens: 1024,
        temperature: 0.7,
      },
    });

    const result = await chat.sendMessage(message);
    const text = result.response.text();

    return NextResponse.json({ text });
  } catch (error: any) {
    console.error('Gemini API error:', error?.message || error);
    const msg = error?.message || '';
    if (msg.includes('API_KEY') || msg.includes('api key') || msg.includes('INVALID')) {
      return NextResponse.json({ error: '❌ Invalid Gemini API key. Please check Vercel environment variables.' }, { status: 500 });
    }
    if (msg.includes('quota') || msg.includes('QUOTA')) {
      return NextResponse.json({ error: '⚠️ Gemini free quota exceeded. Try again later.' }, { status: 500 });
    }
    return NextResponse.json(
      { error: 'AI service temporarily unavailable. Please try again.' },
      { status: 500 }
    );
  }
}
