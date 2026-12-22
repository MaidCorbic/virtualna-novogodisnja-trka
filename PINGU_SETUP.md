# Pingu interactive mascot

An isolated, framework-free widget for the Virtualna novogodišnja trka Tuzla static website.

## Included
- Lazy-loaded Three.js penguin with idle movement, blinking, head motion, wave, happy, thinking and talking states.
- Touch zones for head, belly, beak, wing and medal.
- Bosnian and English interface, browser speech synthesis and speech recognition where supported.
- Supabase Edge Function integration for generative AI replies, with up to 10 recent turns held only in page memory and local starter replies as a fallback.
- Responsive panel and emoji fallback if WebGL/CDN loading fails.

## Generative AI setup

The frontend calls `/functions/v1/pingu-chat` using the existing public Supabase publishable key. Up to 10 recent chat turns are sent with each request for conversational continuity; this history remains only in page memory, is cleared on page reload, and is never written to browser storage. Optional, explicitly approved Pingu memory notes are stored separately on the device. The function keeps the model-provider credential server-side and never reads participant profiles, activity records, or private chat messages.

Before enabling AI replies, configure the Supabase Edge Function secret:

```sh
supabase secrets set OPENAI_API_KEY=YOUR_OPENAI_API_KEY --project-ref cuuroeapokapqdxclxku
```

Optional model override:

```sh
supabase secrets set PINGU_OPENAI_MODEL=gpt-4o-mini --project-ref cuuroeapokapqdxclxku
```

Deploy the function after the secret is configured:

```sh
supabase functions deploy pingu-chat --project-ref cuuroeapokapqdxclxku --no-verify-jwt
```

The Edge Function checks the website Origin, the public Supabase key, input size, and applies a best-effort per-instance IP rate limit. Configure provider-side spend limits and consider a persistent database-backed rate limiter before a high-traffic public launch. The API key must never be committed to Git or placed in browser JavaScript.

## Important limitations
This is an interactive procedural 3D prototype, not yet a final sculpted Blender/GLB character. Browser speech quality and microphone availability depend on the visitor's device and installed voices. Speech synthesis is not a custom Pingu voice and does not provide phoneme-accurate lip sync.

For a premium release, replace procedural geometry with an original optimized Blender GLB featuring a full skeleton, facial blendshapes, phoneme-driven beak animation, cloth secondary motion and optimized textures. Test on mid-range Android devices.

The widget is independent of registration, activity submissions, standings, administration, and the existing community chat.
