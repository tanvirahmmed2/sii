import { NextResponse } from 'next/server';
import { resolveWebsiteFromRequest } from 'src/lib/middleware/websiteResolver';
import { buildHomeListResponse, parseHomeFilters } from 'src/lib/themes/homeApiUtils';

export async function GET(request: any, context: any) {
  try {
    const website = await resolveWebsiteFromRequest(request, context);
    if (!website) {
      return NextResponse.json({ success: false, error: 'Educational institution portal not found.' }, { status: 404 });
    }

    const parsed = parseHomeFilters(request, {
      defaultLimit: 50,
      defaultSort: 'asc',
      allowedOrderBy: {
        order_no: 'order_no',
        id: 'id',
        institution_name: 'institution_name',
        created_at: 'created_at',
      },
      defaultOrderByKey: 'order_no',
    });
    if (!parsed.ok) {
      return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
    }
    const filters = parsed.data;

    // Note: `website_collaborations` is not yet provisioned in `psql/website_tables.psql`.
    // Return an empty list without issuing a failing PostgreSQL query on every cache miss.
    const rows: any[] = [];
    const total = 0;
    return NextResponse.json(
      buildHomeListResponse(rows, total, filters, {
        collaborations: rows,
        payload: { collaborations: rows },
      })
    );
  } catch (error) {
    console.error('Error in home/collaborations API:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch collaborations.' }, { status: 500 });
  }
}
