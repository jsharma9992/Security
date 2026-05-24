import { MongoClient } from 'mongodb'
//Get-Service -Name MongoDB  to start the mongodb

const uri = process.env.MONGO_URI
const options = {}

let client
let clientPromise: Promise<MongoClient>

if (!uri) {
    clientPromise = Promise.reject(new Error('Please add your Mongo URI to .env.local'))
} else if (process.env.NODE_ENV === 'development') {
    const globalWithMongo = global as typeof globalThis & {
        _mongoClientPromise?: Promise<MongoClient>
    }

    if (!globalWithMongo._mongoClientPromise) {
        client = new MongoClient(uri, options)
        globalWithMongo._mongoClientPromise = client.connect()
    }
    clientPromise = globalWithMongo._mongoClientPromise
} else {
    client = new MongoClient(uri, options)
    clientPromise = client.connect()
}

export default clientPromise