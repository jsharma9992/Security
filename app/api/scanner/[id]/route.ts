import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/options';
import getMongoClientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export const runtime = 'nodejs';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: 'You must be logged in to view scan details' },
        { status: 401 }
      );
    }

    const { id: scanId } = await context.params;

    if (!ObjectId.isValid(scanId)) {
      return NextResponse.json(
        { error: 'Invalid scan ID' },
        { status: 400 }
      );
    }

    const client = await getMongoClientPromise();
    const db = client.db();

    const scan = await db.collection('scans').findOne({
      _id: new ObjectId(scanId),
      userId: session.user.id
    });

    if (!scan) {
      return NextResponse.json(
        { error: 'Scan not found or you do not have permission to view it' },
        { status: 404 }
      );
    }

    const techsByCategory: Record<string, any[]> = {};

    if (scan.technologies && Array.isArray(scan.technologies)) {
      scan.technologies.forEach((tech: any) => {
        if (!techsByCategory[tech.category]) {
          techsByCategory[tech.category] = [];
        }
        techsByCategory[tech.category].push({
          name: tech.name,
          version: tech.version,
          confidence: tech.confidence,
          details: tech.details,
          icon_url: tech.icon_url,
          vulnerabilities: tech.vulnerabilities || []
        });
      });
    }

    return NextResponse.json({
      url: scan.url,
      scan_date: scan.scanDate,
      results: techsByCategory
    });

  } catch (error) {
    console.error('Scan details error:', error);
    return NextResponse.json(
      { error: 'An error occurred while fetching scan details' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: 'You must be logged in to delete a scan' },
        { status: 401 }
      );
    }

    const { id: scanId } = await context.params;

    if (!ObjectId.isValid(scanId)) {
      return NextResponse.json(
        { error: 'Invalid scan ID' },
        { status: 400 }
      );
    }

    const client = await getMongoClientPromise();
    const db = client.db();

    const result = await db.collection('scans').deleteOne({
      _id: new ObjectId(scanId),
      userId: session.user.id
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: 'Scan not found or you do not have permission to delete it' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Scan deletion error:', error);
    return NextResponse.json(
      { error: 'An error occurred while deleting the scan' },
      { status: 500 }
    );
  }
}
