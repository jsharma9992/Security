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
    
    if (!scanId || !ObjectId.isValid(scanId)) {
      return NextResponse.json(
        { error: 'Invalid scan ID' },
        { status: 400 }
      );
    }
    
    const client = await getMongoClientPromise();
    const db = client.db();
    
    const scan = await db.collection('subdomainScans').findOne({
      _id: new ObjectId(scanId),
      userId: session.user.id
    });
    
    if (!scan) {
      return NextResponse.json(
        { error: 'Scan not found or you do not have permission to view it' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      scan: {
        id: scan._id.toString(),
        domain: scan.domain,
        scanDate: scan.scanDate,
        subdomains: scan.subdomains,
        subdomainDetails: scan.subdomainDetails || []
      }
    });
    
  } catch (error) {
    console.error('Error fetching scan details:', error);
    return NextResponse.json(
      { error: 'An error occurred while fetching scan details' },
      { status: 500 }
    );
  }
}