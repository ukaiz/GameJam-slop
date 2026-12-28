Set-Location "E:\GameProjects\RunPlatform\SnowSurprise"

$jobs = @(
  @{
    out = "assets_raw\endings\ending_spare_3_raw.png"
    refs = @("assets_raw\endings\ending_spare_1_raw.png", "public\images\empress_glacier_p2.png", "public\images\player_portrait.png")
    prompt = "16-bit SNES pixel art cutscene illustration, wide 16:9 celebratory panoramic shot. ROLE: ending scene CG frame 3 (Spare & Marry - Wedding). SUBJECT: A cozy joyful winter wedding under a dazzling aurora sky shimmering in cyan, rose-pink, and warm gold above the thawed glacial citadel arch; the heroic boxer (without gloves, wearing a neat scarf and festive coat) and Empress Glacier (wearing a flowing icy-white and plum bridal veil with her crystalline antler crown) stand together holding hands and smiling warmly as golden snow petals drift around them. ART DIRECTION: crisp authentic 16-bit pixel art matching ending_spare_1_raw.png, clean pixel clusters, limited color ramps, warm lantern glow contrasted against the aurora night sky. EXCLUDE: text, UI, dialogue boxes, borders, frames, speech bubbles, signatures, watermarks."
  },
  @{
    out = "assets_raw\endings\ending_defeat_1_raw.png"
    refs = @("assets_raw\endings\ending_spare_1_raw.png", "public\images\empress_glacier_p2.png", "public\images\player_portrait.png", "public\images\domain_empress_glacier_p2.png")
    prompt = "16-bit SNES pixel art cutscene illustration, wide 16:9 dynamic action climax shot. ROLE: ending scene CG frame 1 (Defeat Once & For All). SUBJECT: Mid-air impact moment in the glacial aurora arena; the heroic boxer delivers a blazing final uppercut with a glowing red-gold boxing glove that shatters Empress Glacier's crystalline ice barrier and antler crown into brilliant flying shards of cyan and white ice. Dramatic diagonal composition, bright impact burst radiating from the punch. ART DIRECTION: crisp authentic 16-bit pixel art matching ending_spare_1_raw.png and domain_empress_glacier_p2.png, bold silhouettes, limited color ramps, high-contrast cyan/indigo backdrop with blazing white-gold hit flash. EXCLUDE: text, UI, dialogue boxes, borders, frames, speech bubbles, signatures, watermarks."
  },
  @{
    out = "assets_raw\endings\ending_defeat_2_raw.png"
    refs = @("assets_raw\endings\ending_spare_1_raw.png", "public\images\domain_empress_glacier_p2.png")
    prompt = "16-bit SNES pixel art cutscene illustration, wide 16:9 dramatic landscape shot. ROLE: ending scene CG frame 2 (Defeat Once & For All). SUBJECT: The towering frozen glacial citadel and ice throne crumble and fracture into mist and sparkling ice dust as dark blizzard storm clouds split open across the sky, letting the first powerful rays of warm golden sunrise pour through onto the snowfield below. No characters close-up, epic wide environmental storytelling. ART DIRECTION: crisp authentic 16-bit pixel art matching ending_spare_1_raw.png, clean pixel clusters, limited color ramps shifting from deep indigo and icy cyan shadows to warm amber-gold dawn light. EXCLUDE: text, UI, dialogue boxes, borders, frames, speech bubbles, signatures, watermarks."
  },
  @{
    out = "assets_raw\endings\ending_defeat_3_raw.png"
    refs = @("assets_raw\endings\ending_spare_1_raw.png", "public\images\player_portrait.png")
    prompt = "16-bit SNES pixel art cutscene illustration, wide 16:9 serene victorious wide shot. ROLE: ending scene CG frame 3 (Defeat Once & For All). SUBJECT: Seen from slightly behind at sunrise, the heroic boxer stands peacefully atop the calm melted ice arena overlooking snow-dusted pine valleys under a bright clear golden-blue morning sky, holding his red boxing gloves at his sides as the eternal winter finally ends and gentle sunlight glints across the horizon. ART DIRECTION: crisp authentic 16-bit pixel art matching ending_spare_1_raw.png, clean pixel clusters, limited color ramps with luminous warm sky blue, soft peach-gold clouds, crisp snow highlights, and cool mountain shadows. EXCLUDE: text, UI, dialogue boxes, borders, frames, speech bubbles, signatures, watermarks."
  }
)

$neg = "text, letters, UI, dialogue box, speech bubble, watermark, border, blurry, photo-realistic, 3D render, smooth gradient, duplicate character"

foreach ($j in $jobs) {
  Write-Host "=== Generating $($j.out) ==="
  $argsList = @("generate", "image", "--aspect-ratio", "16:9")
  foreach ($r in $j.refs) { $argsList += @("--reference-image", $r) }
  $argsList += @("--out", $j.out, "--prompt", $j.prompt, "--negative-prompt", $neg)
  & rundot @argsList
  Start-Sleep -Seconds 3
}
Write-Host "=== ALL DONE ==="
