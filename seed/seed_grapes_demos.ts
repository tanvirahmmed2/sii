import { pool } from './db.ts';
import { ALL_TASKS } from '../src/lib/templates/templateTables.ts';
import { getDefaultMergeTagsForTask } from '../src/lib/templates/mergeTags.ts';
import { buildDemoTemplateGjs } from '../src/lib/templates/grapesTemplateDemos.ts';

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

async function main() {
  try {
    await seedSystemTemplateDemos();
    console.log('✅ All GrapesJS print template demos seeded successfully!');
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('❌ Demo seed failed:', err);
  process.exit(1);
});
