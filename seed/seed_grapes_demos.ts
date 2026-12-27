import { pool } from './db.ts';
import { ALL_TASKS } from '../src/lib/templates/templateTables.ts';
import { getDefaultMergeTagsForTask } from '../src/lib/templates/mergeTags.ts';
import { buildDemoTemplateGjs } from '../src/lib/templates/grapesTemplateDemos.ts';
import { WEBSITE_CARD_SCHEMAS } from '../src/lib/themes/cardSchemas.ts';

function buildDemoCardGjs(cardKey: string, primaryColor: string, accentColor: string, radiusPx: number) {
  const spec = WEBSITE_CARD_SCHEMAS.find((s) => s.cardKey === cardKey);
  const title = spec?.title || cardKey;
  const prefix = spec?.detailPrefix || `/${cardKey}s`;
  const action = spec?.actionLabel || 'View Details';
  return {
    gjs: true,
    html: `<article style="border:1px solid var(--border,#e2e8f0);border-radius:${radiusPx}px;background:var(--surface,#ffffff);color:var(--fg,#0f172a);padding:18px;display:flex;flex-direction:column;gap:8px;min-width:0;transition:transform 150ms ease,box-shadow 150ms ease;">
  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
    <span style="display:inline-flex;padding:2px 9px;border-radius:999px;font-size:10px;font-weight:700;background:${primaryColor}18;color:${primaryColor};">${title.replace(' Card', '')}</span>
    <span data-gjs-bind-field="published_date" data-gjs-bind-formatter="date" style="font-size:11px;opacity:0.65;">{{ item.published_date }}</span>
  </div>
  <h3 data-gjs-bind-field="title" style="font-size:16px;font-weight:700;line-height:1.35;margin:0;">{{ item.title }}</h3>
  <p data-gjs-bind-field="description" style="font-size:12.5px;line-height:1.55;opacity:0.78;margin:0;">{{ item.description }}</p>
  <a href="${prefix}/{{ item.slug }}" data-gjs-href-template="${prefix}/{{ item.slug }}" style="margin-top:auto;font-size:12px;font-weight:700;color:${accentColor};text-decoration:none;">${action} →</a>
</article>`,
    css: '',
  };
}

async function seedSystemTemplateDemos() {
  console.log('Seeding native GrapesJS demos for all 11 system_*_templates tables...');
  for (const cfg of ALL_TASKS) {
    const slug = `demo-${cfg.key.replace(/_/g, '-')}-gjs`;
    const name = `${cfg.title.replace(' Templates', '')} — Official Demo`;
    const front = buildDemoTemplateGjs(cfg.key, 'front');
    const back = cfg.supportsBackSide
      ? buildDemoTemplateGjs(cfg.key, 'back')
      : { gjs: true, html: '', css: '' };
    const unit = cfg.defaultUnit || 'mm';

    const existing = await pool.query(`SELECT id FROM ${cfg.systemTable} WHERE slug = $1 LIMIT 1`, [slug]);
    if (existing.rows.length > 0) {
      await pool.query(
        `UPDATE ${cfg.systemTable}
         SET name = $1, puck_data = $2::jsonb, puck_back_data = $3::jsonb,
             dimension_width = $4, dimension_height = $5, dimension_unit = $6,
             is_active = TRUE, is_system_default = TRUE, updated_at = NOW()
         WHERE id = $7`,
        [name, JSON.stringify(front), JSON.stringify(back), cfg.defaultWidth, cfg.defaultHeight, unit, existing.rows[0].id]
      );
      console.log(`  ↻ Updated ${cfg.systemTable}: ${name}`);
    } else {
      await pool.query(
        `INSERT INTO ${cfg.systemTable}
         (name, slug, description, dimension_width, dimension_height, dimension_unit,
          puck_data, puck_back_data, fabric_data, fabric_back_data,
          available_merge_tags, is_active, is_system_default)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, '{}'::jsonb, '{}'::jsonb, $9::jsonb, TRUE, TRUE)`,
        [
          name,
          slug,
          `Production-ready native GrapesJS template for ${cfg.title}.`,
          cfg.defaultWidth,
          cfg.defaultHeight,
          unit,
          JSON.stringify(front),
          JSON.stringify(back),
          JSON.stringify(getDefaultMergeTagsForTask(cfg.key)),
        ]
      );
      console.log(`  ✓ Inserted ${cfg.systemTable}: ${name}`);
    }
  }
}

async function seedThemeDemoCards() {
  console.log('Seeding native GrapesJS demo cards into website_themes.card_styles.cards...');
  const themesRes = await pool.query(`SELECT id, name, design_tokens, card_styles FROM website_themes ORDER BY id ASC`);
  const cardKeys = ['notice', 'news', 'event', 'course', 'teacher', 'award', 'club'];

  for (const th of themesRes.rows) {
    const tokens = th.design_tokens || {};
    const existingCardStyles = th.card_styles && typeof th.card_styles === 'object' ? th.card_styles : {};
    const primary = String(tokens.primaryColor || '#2563EB');
    const accent = String(tokens.accentColor || '#06B6D4');
    const radiusPx = parseInt(String(tokens.borderRadius || '12'), 10) || 12;

    const cards = cardKeys
      .map((cardKey, idx) => {
        const spec = WEBSITE_CARD_SCHEMAS.find((s) => s.cardKey === cardKey);
        if (!spec) return null;
        return {
          id: idx + 1,
          theme_id: Number(th.id),
          card_key: cardKey,
          title: spec.title,
          source_table: spec.sourceTable,
          description: spec.description,
          puck_data: buildDemoCardGjs(cardKey, primary, accent, radiusPx),
          is_active: true,
          sort_order: idx + 1,
        };
      })
      .filter(Boolean);

    const nextCardStyles = {
      ...existingCardStyles,
      variant: existingCardStyles.variant || 'elevated',
      radius: existingCardStyles.radius || `${radiusPx}px`,
      cards,
    };

    await pool.query(
      `UPDATE website_themes SET card_styles = $1::jsonb, updated_at = NOW() WHERE id = $2`,
      [JSON.stringify(nextCardStyles), th.id]
    );
    console.log(`  ✓ Seeded ${cards.length} native GrapesJS cards for theme #${th.id} (${th.name})`);
  }
}

async function main() {
  try {
    await seedSystemTemplateDemos();
    await seedThemeDemoCards();
    console.log('✅ All GrapesJS demos seeded successfully!');
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('❌ Demo seed failed:', err);
  process.exit(1);
});
