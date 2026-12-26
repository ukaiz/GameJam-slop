/**
 * Asset manifest — loads pixel-art sprites, 6 per-boss domains, FX, KO frames, and intro portraits.
 */
import type { AssetsManifest, UnresolvedAsset } from 'pixi.js';

export interface Manifest extends AssetsManifest {
    bundles: { name: string; assets: UnresolvedAsset[] }[];
}

export const MANIFEST: Manifest = {
    bundles: [
        {
            name: 'critical',
            assets: [
                { alias: 'domain_chilly_champ', src: 'images/domain_chilly_champ.png' },
                { alias: 'domain_jack_gift', src: 'images/domain_jack_gift.png' },
                { alias: 'domain_coal_yeti', src: 'images/domain_coal_yeti.png' },
                { alias: 'domain_baron_peppermint', src: 'images/domain_baron_peppermint.png' },
                { alias: 'domain_empress_glacier', src: 'images/domain_empress_glacier.png' },
                { alias: 'domain_empress_glacier_p2', src: 'images/domain_empress_glacier_p2.png' },
                { alias: 'player_glove', src: 'images/player_glove.png' },
                { alias: 'player_portrait', src: 'images/player_portrait.png' },
                { alias: 'snowman_disguise', src: 'images/snowman_disguise.png' },
                { alias: 'chilly_champ', src: 'images/chilly_champ.png' },
                { alias: 'gift_disguise', src: 'images/gift_disguise.png' },
                { alias: 'jack_gift', src: 'images/jack_gift.png' },
                { alias: 'campfire_disguise', src: 'images/campfire_disguise.png' },
                { alias: 'coal_yeti', src: 'images/coal_yeti.png' },
                { alias: 'cocoa_disguise', src: 'images/cocoa_disguise.png' },
                { alias: 'baron_peppermint', src: 'images/baron_peppermint.png' },
                { alias: 'snowglobe_disguise', src: 'images/snowglobe_disguise.png' },
                { alias: 'empress_glacier', src: 'images/empress_glacier.png' },
                { alias: 'empress_glacier_p2', src: 'images/empress_glacier_p2.png' },
                { alias: 'fx_icicle_uppercut', src: 'images/fx_icicle_uppercut.png' },
                { alias: 'fx_spring_parry', src: 'images/fx_spring_parry.png' },
                { alias: 'fx_thermal_dash', src: 'images/fx_thermal_dash.png' },
                { alias: 'fx_mint_freeze', src: 'images/fx_mint_freeze.png' },
                { alias: 'ko_hit_chilly_champ', src: 'images/ko_hit_chilly_champ.png' },
                { alias: 'ko_chilly_champ', src: 'images/ko_chilly_champ.png' },
                { alias: 'ko_hit_jack_gift', src: 'images/ko_hit_jack_gift.png' },
                { alias: 'ko_jack_gift', src: 'images/ko_jack_gift.png' },
                { alias: 'ko_hit_coal_yeti', src: 'images/ko_hit_coal_yeti.png' },
                { alias: 'ko_coal_yeti', src: 'images/ko_coal_yeti.png' },
                { alias: 'ko_hit_baron_peppermint', src: 'images/ko_hit_baron_peppermint.png' },
                { alias: 'ko_baron_peppermint', src: 'images/ko_baron_peppermint.png' },
                { alias: 'ko_hit_empress_glacier', src: 'images/ko_hit_empress_glacier.png' },
                { alias: 'ko_empress_glacier', src: 'images/ko_empress_glacier.png' },
                { alias: 'baki_coal_yeti', src: 'images/baki_coal_yeti.png' },
                { alias: 'baki_jack_gift', src: 'images/baki_jack_gift.png' },
                { alias: 'baki_baron_peppermint', src: 'images/baki_baron_peppermint.png' },
                { alias: 'baki_empress_glacier', src: 'images/baki_empress_glacier.png' },
                { alias: 'baki_chilly_champ', src: 'images/baki_chilly_champ.png' },
                { alias: 'baki_group_lineup', src: 'images/baki_group_lineup.png' },
            ],
        },
        {
            name: 'deferred',
            assets: [],
        },
    ],
};

export const CRITICAL_BUNDLES: string[] = MANIFEST.bundles
    .filter((b) => b.name !== 'deferred' && b.assets.length > 0)
    .map((b) => b.name);

export const DEFERRED_BUNDLES: string[] = MANIFEST.bundles
    .filter((b) => b.name === 'deferred' && b.assets.length > 0)
    .map((b) => b.name);
