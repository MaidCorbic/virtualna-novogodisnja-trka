# Pingu interactive mascot

An isolated, framework-free widget for the Virtualna novogodišnja trka Tuzla static website.

## Included
- Lazy-loaded Three.js 3D penguin built from procedural geometry.
- Idle movement, blinking, head motion, wave, happy, thinking and talking states.
- Raycast touch zones: head, belly, beak, wing and medal.
- Bosnian and English interface, starter local replies, speech synthesis and browser speech recognition where supported.
- Optional remote chat endpoint via window.PINGU_CONFIG.chatEndpoint.
- Emoji fallback when WebGL or the CDN is unavailable.

## Important limitations
This first version is an interactive 3D prototype, not the final sculpted Blender/GLB character. The starter replies are a small local intent map, not generative AI. Voice quality and microphone support depend on the visitor's browser and installed voices.

For open-ended AI conversations, configure a trusted server endpoint returning JSON in the form {"reply":"..."} and set window.PINGU_CONFIG.chatEndpoint before this module loads. The endpoint must validate input, rate-limit requests, enforce a Pingu persona, and never expose private participant data. Do not put model-provider API keys or Supabase service-role keys in frontend code or Git.

For a premium release, replace procedural geometry with an original Blender GLB featuring a full skeleton, facial blendshapes, phoneme-driven beak animation, cloth secondary motion and optimized textures. Test on mid-range Android devices before enabling by default.

The widget does not modify registration, submissions, leaderboard, administration, or the existing community chat.
