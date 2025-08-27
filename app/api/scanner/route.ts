import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/options';
import clientPromise from '@/lib/mongodb';
import { IScan, ITechnology } from '@/lib/schemas';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'You must be logged in to perform a scan' },
        { status: 401 }
      );
    }
    
    const data = await req.json();
    const { url } = data;
    
    if (!url) {
      return NextResponse.json(
        { error: 'URL is required' },
        { status: 400 }
      );
    }
    
    try {
      new URL(url);
    } catch (error) {
      return NextResponse.json(
        { error: 'Invalid URL format' },
        { status: 400 }
      );
    }
    
    const client = await clientPromise;
    const db = client.db();
    
    const scan: IScan = {
      userId: session.user.id as string,
      url,
      scanDate: new Date(),
      status: 'in_progress',
      progress: 0,
      totalTechnologies: 0,
      technologies: []
    };
    
    const result = await db.collection('scans').insertOne(scan);
    const scanId = result.insertedId;
    
    const technologies = await performScan(url, scanId.toString());
    
    await db.collection('scans').updateOne(
      { _id: scanId },
      {
        $set: {
          status: 'completed',
          progress: 100,
          totalTechnologies: technologies.length,
          technologies
        }
      }
    );
    
    return NextResponse.json({
      success: true,
      scanId: scanId.toString(),
      url,
      technologies
    });
    
  } catch (error) {
    console.error('Scan error:', error);
    return NextResponse.json(
      { error: 'An error occurred while scanning the website' },
      { status: 500 }
    );
  }
}

async function performScan(targetUrl: string, scanId: string): Promise<ITechnology[]> {
  try {
    const API_KEY = process.env.BUILTWITH_API_KEY || '012c3d56-5d9c-4700-9535-825a6b39fc38';
    const apiUrl = `https://api.builtwith.com/v21/api.json?KEY=${API_KEY}&LOOKUP=${targetUrl}`;
    
    const response = await fetch(apiUrl, { 
      headers: { 'Content-Type': 'application/json' },
      next: { revalidate: 0 }
    });
    
    if (!response.ok) {
      throw new Error(`API returned ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    if (!data.Results || !data.Results[0]?.Result?.Paths?.[0]?.Technologies) {
      return [];
    }
    
    const rawTechnologies = data.Results[0].Result.Paths[0].Technologies;
    return processRawTechnologies(rawTechnologies);
    
  } catch (error) {
    console.error('API scan error:', error);
    throw error;
  }
}

function processRawTechnologies(rawTechnologies: any[]): ITechnology[] {
  const results: ITechnology[] = [];
  
  rawTechnologies.forEach(tech => {
    if (!tech.Categories || !Array.isArray(tech.Categories)) return;
    
    tech.Categories.forEach((category: string) => {
      category = category.trim();
      if (!category) return;
      
      results.push({
        category,
        name: tech.Name || 'Unknown Technology',
        version: tech.Version || null,
        confidence: tech.Confidence || 100,
        details: tech.Description || null,
        icon_url: getIconUrl(tech.Name || '')
      });
    });
  });
  
  return results;
}

function getIconUrl(techName: string): string {
  const techKey = techName.toLowerCase().replace(/\s+/g, '');
  
  const iconMap: Record<string, string> = {
    'react': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/react.svg',
    'vuejs': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/vuedotjs.svg',
    'angular': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/angular.svg',
    'bootstrap': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/bootstrap.svg',
    'tailwindcss': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/tailwindcss.svg',
    'php': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/php.svg',
    'nodejs': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/nodedotjs.svg',
    'mysql': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/mysql.svg',
    'postgresql': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/postgresql.svg',
    'mongodb': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/mongodb.svg',
    'wordpress': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/wordpress.svg',
    'jquery': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/jquery.svg',
    'aws': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/amazonaws.svg',
    'googleanalytics': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/googleanalytics.svg',
    'cloudflare': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/cloudflare.svg',
    'googlefonts': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/googlefonts.svg',
    'fontawesome': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/fontawesome.svg',
    'typescript': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/typescript.svg',
    'javascript': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/javascript.svg',
    'html5': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/html5.svg',
    'css3': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/css3.svg',
    'sass': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/sass.svg'
  };
  
  return iconMap[techKey] || 'https://cdn-icons-png.flaticon.com/512/4257/4257483.png';
}