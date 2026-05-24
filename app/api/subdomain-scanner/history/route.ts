import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/options';

import getMongoClientPromise from '@/lib/mongodb';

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
    
    const client = await getMongoClientPromise();
    const db = client.db();
    
    const scans = await db.collection('subdomainScans')
      .find({ userId: session.user.id })
      .sort({ scanDate: -1 })
      .limit(10)
      .toArray();
    
    const history = scans.map((scan) => ({
      domain: scan.domain,
      count: Array.isArray(scan.subdomains) ? scan.subdomains.length : 0,
      date: new Date(scan.scanDate).toLocaleString(),
      cloudflareCount: scan.subdomainDetails?.filter((detail: any) => detail.isCloudflare).length || 0
    }));
    
    return NextResponse.json({
      success: true,
      history
    });
    
  } catch (error) {
    console.error('Error fetching scan history:', error);
    return NextResponse.json(
      { error: 'An error occurred while fetching scan history' },
      { status: 500 }
    );
  }
}