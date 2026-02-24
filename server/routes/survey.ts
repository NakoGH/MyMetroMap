import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const router = Router();
const prisma = new PrismaClient();

// Validation schema
const surveySchema = z.object({
  question1: z.number().int().min(1).max(5),
  question2: z.number().int().min(1).max(5),
  question3: z.number().int().min(1).max(5),
  question4: z.number().int().min(1).max(5),
  question5: z.number().int().min(1).max(5),
  openFeedback: z.string().max(5000),
  userProfile: z.object({
    profession: z.string().optional(),
    domicile: z.string().optional(),
    travail: z.string().optional(),
    mapType: z.string().optional(),
    geometry: z.string().optional(),
    lineColor: z.string().optional(),
    colorMode: z.string().optional(),
    modeAffichage: z.string().optional(),
    basemap: z.string().optional(),
    showBusLines: z.boolean().optional(),
  }),
  mapConfig: z.object({
    basemap: z.string().optional(),
    colorMode: z.string().optional(),
    lineColor: z.string().optional(),
    geometry: z.string().optional(),
    mapType: z.string().optional(),
  }),
});

// POST /api/survey - Submit a survey response
router.post('/survey', async (req: Request, res: Response) => {
  try {
    // Validate request body
    const validatedData = surveySchema.parse(req.body);

    // Save to database
    const surveyResponse = await prisma.surveyResponse.create({
      data: {
        question1: validatedData.question1,
        question2: validatedData.question2,
        question3: validatedData.question3,
        question4: validatedData.question4,
        question5: validatedData.question5,
        openFeedback: validatedData.openFeedback,
        userProfile: validatedData.userProfile,
        mapConfig: validatedData.mapConfig,
      },
    });

    console.log('Survey response saved:', surveyResponse.id);

    // Return success response
    res.status(201).json({
      success: true,
      id: surveyResponse.id,
      message: 'Merci pour votre retour !',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      // Validation error
      res.status(400).json({
        success: false,
        error: 'Données invalides',
        details: error.errors,
      });
    } else {
      // Database or other error
      console.error('Error saving survey response:', error);
      res.status(500).json({
        success: false,
        error: 'Erreur lors de l\'enregistrement de votre réponse',
      });
    }
  }
});

// GET /api/survey/stats - Get basic stats (optional)
router.get('/survey/stats', async (_req: Request, res: Response) => {
  try {
    const count = await prisma.surveyResponse.count();
    const avgRatings = await prisma.surveyResponse.aggregate({
      _avg: {
        question1: true,
        question2: true,
        question3: true,
        question4: true,
        question5: true,
      },
    });

    res.json({
      success: true,
      totalResponses: count,
      averageRatings: avgRatings._avg,
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur lors de la récupération des statistiques',
    });
  }
});

export default router;
