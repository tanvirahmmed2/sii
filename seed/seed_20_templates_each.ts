import { pool } from './db.ts';
import { ALL_TASKS } from '../src/lib/templates/templateTables.ts';
import { getDefaultMergeTagsForTask } from '../src/lib/templates/mergeTags.ts';
import {
  SIMPLE_STYLE_PRESETS,
  buildPackTemplateGjs,
  buildTemplateDisplayName,
} from '../src/lib/templates/grapesTemplatePacks.ts';
import { buildDemoTemplateGjs } from '../src/lib/templates/grapesTemplateDemos.ts';

async function main() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Update official demo admit card so it also includes the Exam Routine section below student info
    const admitDemo = buildDemoTemplateGjs('admit_card', 'front');
    await client.query(
      `UPDATE system_admit_card_templates
       SET puck_data = $1::jsonb, html_content = $2, css_content = $3,
           available_merge_tags = $4::jsonb, updated_at = NOW()
       WHERE slug = 'demo-admit-card-gjs'`,
      [
        JSON.stringify(admitDemo),
        admitDemo.html,
        admitDemo.css || '',
        JSON.stringify(getDefaultMergeTagsForTask('admit_card')),
      ]
    );

    const summary: Record<string, number> = {};

    for (const task of ALL_TASKS) {
      const mergeTagsJson = JSON.stringify(getDefaultMergeTagsForTask(task.key));
      let upserted = 0;

      for (const preset of SIMPLE_STYLE_PRESETS) {
        const slug = `${task.key.replace(/_/g, '-')}-${String(preset.index).padStart(2, '0')}-${preset.slug}`;
        const name = buildTemplateDisplayName(task.key, preset);
        const description =
          task.key === 'admit_card'
            ? `Simple ${preset.label} A4 admit card with exam routine table placed after candidate info.`
            : `Simple ${preset.label} ${task.supportsBackSide ? 'CR80 double-sided' : task.key === 'student_certificate' ? 'A4 landscape' : 'A4 portrait'} template.`;

        const front = buildPackTemplateGjs(task.key, preset, 'front');
        const back = task.supportsBackSide
          ? buildPackTemplateGjs(task.key, preset, 'back')
          : { gjs: true, html: '', css: '' };

        await client.query(
          `INSERT INTO ${task.systemTable} (
            name, slug, description,
            dimension_width, dimension_height, dimension_unit,
            puck_data, puck_back_data,
            fabric_data, fabric_back_data,
            html_content, html_back_content, css_content,
            available_merge_tags,
            is_active, is_system_default
          ) VALUES (
            $1, $2, $3,
            $4, $5, $6,
            $7::jsonb, $8::jsonb,
            '{}'::jsonb, '{}'::jsonb,
            $9, $10, $11,
            $12::jsonb,
            TRUE, FALSE
          )
          ON CONFLICT (slug) DO UPDATE SET
            name = EXCLUDED.name,
            description = EXCLUDED.description,
            dimension_width = EXCLUDED.dimension_width,
            dimension_height = EXCLUDED.dimension_height,
            dimension_unit = EXCLUDED.dimension_unit,
            puck_data = EXCLUDED.puck_data,
            puck_back_data = EXCLUDED.puck_back_data,
            html_content = EXCLUDED.html_content,
            html_back_content = EXCLUDED.html_back_content,
            css_content = EXCLUDED.css_content,
            available_merge_tags = EXCLUDED.available_merge_tags,
            is_active = TRUE,
            updated_at = NOW()`,
          [
            name,
            slug,
            description,
            task.defaultWidth,
            task.defaultHeight,
            task.defaultUnit || 'mm',
            JSON.stringify(front),
            JSON.stringify(back),
            front.html,
            back.html || '',
            front.css || '',
            mergeTagsJson,
          ]
        );
        upserted += 1;
      }

      summary[task.systemTable] = upserted;
    }

    await client.query('COMMIT');
    console.log('SEEDED_UPSERTS:', JSON.stringify(summary, null, 2));

    const counts: Record<string, number> = {};
    for (const task of ALL_TASKS) {
      const r = await pool.query(`SELECT COUNT(*)::int AS cnt FROM ${task.systemTable}`);
      counts[task.systemTable] = r.rows[0].cnt;
    }
    console.log('TOTAL_DB_COUNTS:', JSON.stringify(counts, null, 2));

    // Verify all admit cards place exam routine strictly after student_name
    const admitCheck = await pool.query(
      `SELECT slug,
              POSITION('{{student_name}}' IN html_content) AS student_pos,
              POSITION('{{exam_routine_table}}' IN html_content) AS routine_pos
       FROM system_admit_card_templates
       ORDER BY id ASC`
    );
    const badAdmits = admitCheck.rows.filter(
      (r: any) => !(r.student_pos > 0 && r.routine_pos > r.student_pos)
    );
    console.log('ADMIT_CARD_ORDER_CHECK:', {
      total: admitCheck.rows.length,
      valid: admitCheck.rows.length - badAdmits.length,
      invalid: badAdmits,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed and rolled back:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

main();
