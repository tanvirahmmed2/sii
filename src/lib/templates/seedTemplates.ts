import { queryDb } from '../database/db';
import { ALL_TASKS } from './templateTables';
import { getDefaultMergeTagsForTask } from './mergeTags';
import { buildDemoTemplateGjs } from './grapesTemplateDemos';

export interface SeedTemplateResult {
  action: 'created' | 'already_exists' | 'error';
  table: string;
  template?: any;
  slug?: string;
  error?: string;
}

export async function seedSystemTemplates(developerId: string | number | null = null): Promise<SeedTemplateResult[]> {
  const results: SeedTemplateResult[] = [];
  for (const cfg of ALL_TASKS) {
    try {
      const defaultSlug = `demo-${cfg.key.replace(/_/g, '-')}-gjs`;
      const defaultName = `${cfg.title.replace(' Templates', '')} — Official Demo`;

      const checkRes = await queryDb(
        `SELECT id FROM ${cfg.systemTable} WHERE slug = $1 LIMIT 1`,
        [defaultSlug]
      );

      if (checkRes.rows.length === 0) {
        const unit = cfg.defaultUnit || 'mm';
        const gjsFront = buildDemoTemplateGjs(cfg.key, 'front');
        const gjsBack = cfg.supportsBackSide
          ? buildDemoTemplateGjs(cfg.key, 'back')
          : { gjs: true, html: '', css: '' };

        const insertRes = await queryDb(
          `INSERT INTO ${cfg.systemTable}
           (name, slug, description, dimension_width, dimension_height, dimension_unit, puck_data, puck_back_data, fabric_data, fabric_back_data, available_merge_tags, is_active, is_system_default, created_by_developer_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, '{}'::jsonb, '{}'::jsonb, $9::jsonb, TRUE, TRUE, $10)
           RETURNING id, name, slug`,
          [
            defaultName,
            defaultSlug,
            `Production-ready native GrapesJS template for ${cfg.title}.`,
            cfg.defaultWidth,
            cfg.defaultHeight,
            unit,
            JSON.stringify(gjsFront),
            JSON.stringify(gjsBack),
            JSON.stringify(getDefaultMergeTagsForTask(cfg.key)),
            developerId,
          ]
        );
        results.push({ action: 'created', table: cfg.systemTable, template: insertRes.rows[0] });
      } else {
        results.push({ action: 'already_exists', table: cfg.systemTable, slug: defaultSlug });
      }
    } catch (e: any) {
      console.error(`Error seeding template for ${cfg.systemTable}:`, e.message);
      results.push({ action: 'error', table: cfg.systemTable, error: e.message });
    }
  }
  return results;
}
