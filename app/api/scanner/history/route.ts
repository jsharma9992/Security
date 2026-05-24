import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/options';
import getMongoClientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'You must be logged in to view scan history' },
        { status: 401 }
      );
    }
    
    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '5');
    const skip = (page - 1) * limit;
    
    const client = await getMongoClientPromise();
    const db = client.db();
    
    const scans = await db.collection('scans')
      .find({ userId: session.user.id })
      .sort({ scanDate: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();
    
    const total = await db.collection('scans')
      .countDocuments({ userId: session.user.id });
    
    const processedScans = scans.map(scan => {
      const categories = [...new Set(scan.technologies?.map((tech: any) => tech.category) || [])];
      
      return {
        id: scan._id.toString(),
        url: scan.url,
        scanDate: scan.scanDate,
        status: scan.status,
        tech_count: scan.totalTechnologies,
        categories
      };
    });
    
    return NextResponse.json({
      scans: processedScans,
      total,
      pages: Math.ceil(total / limit),
      currentPage: page
    });
    
  } catch (error) {
    console.error('History fetch error:', error);
    return NextResponse.json(
      { error: 'An error occurred while fetching scan history' },
      { status: 500 }
    );
  }
}