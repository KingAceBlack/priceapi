// api/data.js - Vercel Serverless Function with Vercel KV Storage
// This version uses Vercel KV for persistent storage across function invocations

import { kv } from '@vercel/kv';

const DATA_KEY = 'csv_data';
const METADATA_KEY = 'csv_metadata';

export default async function handler(req, res) {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // Handle preflight request
    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    try {
        switch (req.method) {
            case 'GET':
                // Return all data
                const data = await kv.get(DATA_KEY) || [];
                const metadata = await kv.get(METADATA_KEY) || {};

                return res.status(200).json({
                    success: true,
                    data: data,
                    metadata: metadata
                });

            case 'POST':
                // Save new data
                const { data: postData, fileName } = req.body;

                if (!postData || !Array.isArray(postData)) {
                    return res.status(400).json({
                        success: false,
                        error: 'Invalid data format. Expected an array.'
                    });
                }

                const newMetadata = {
                    fileName: fileName || 'unknown.csv',
                    uploadTime: new Date().toISOString(),
                    recordCount: postData.length,
                    fieldCount: postData.length > 0 ? Object.keys(postData[0]).length : 0
                };

                // Save to Vercel KV
                await kv.set(DATA_KEY, postData);
                await kv.set(METADATA_KEY, newMetadata);

                return res.status(200).json({
                    success: true,
                    message: 'Data saved successfully',
                    metadata: newMetadata
                });

            case 'DELETE':
                // Clear all data
                await kv.del(DATA_KEY);
                await kv.del(METADATA_KEY);

                return res.status(200).json({
                    success: true,
                    message: 'Data cleared successfully'
                });

            default:
                return res.status(405).json({
                    success: false,
                    error: 'Method not allowed'
                });
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: error.message
        });
    }
}