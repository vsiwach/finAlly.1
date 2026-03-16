import { auth } from "@/features/auth/lib/auth";
import { buildUserProfile, filterByRelevance } from "@/features/recommendations/lib/personalization";
import { getCreditCardProducts, getTopCompanies } from "@/features/recommendations/lib/recommendation-queries";
import { rankCreditCards, rankBanking, rankLoans, rankMortgages } from "@/features/recommendations/lib/ranking-engine";
import type { ProductCategory, RankedRecommendation } from "@/features/recommendations/lib/types";

const VALID_CATEGORIES: ProductCategory[] = ["credit_cards", "banking", "loans", "mortgages"];
const DISCLAIMER_NO_FEATURES =
  "Feature comparison is limited for this category. Rankings are based on how well companies treat consumers (complaint resolution, response times) using CFPB data.";

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(req.url);
    const category = (url.searchParams.get("category") ?? "credit_cards") as ProductCategory;

    if (!VALID_CATEGORIES.includes(category)) {
      return Response.json(
        { error: `Invalid category. Must be one of: ${VALID_CATEGORIES.join(", ")}` },
        { status: 400 }
      );
    }

    // Build user profile from Plaid data
    const profile = await buildUserProfile(session.user.id);

    let result: RankedRecommendation;

    switch (category) {
      case "credit_cards": {
        const products = await getCreditCardProducts();
        const ranked = rankCreditCards(products, profile);
        const personalized = filterByRelevance(ranked, profile);
        result = {
          category,
          products: personalized.slice(0, 10),
          hasFeatureData: true,
          disclaimer: null,
        };
        break;
      }
      case "banking": {
        const companies = await getTopCompanies("banking");
        const ranked = rankBanking(companies, profile);
        const personalized = filterByRelevance(ranked, profile);
        result = {
          category,
          products: personalized.slice(0, 10),
          hasFeatureData: false,
          disclaimer: DISCLAIMER_NO_FEATURES,
        };
        break;
      }
      case "loans": {
        const companies = await getTopCompanies("loans");
        const ranked = rankLoans(companies, profile);
        const personalized = filterByRelevance(ranked, profile);
        result = {
          category,
          products: personalized.slice(0, 10),
          hasFeatureData: false,
          disclaimer: DISCLAIMER_NO_FEATURES,
        };
        break;
      }
      case "mortgages": {
        const companies = await getTopCompanies("mortgages");
        const ranked = rankMortgages(companies, profile);
        const personalized = filterByRelevance(ranked, profile);
        result = {
          category,
          products: personalized.slice(0, 10),
          hasFeatureData: false,
          disclaimer: DISCLAIMER_NO_FEATURES,
        };
        break;
      }
    }

    return Response.json(result);
  } catch (error) {
    console.error("Failed to fetch recommendations:", error);
    return Response.json(
      { error: "Failed to fetch recommendations" },
      { status: 500 }
    );
  }
}
