/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-explicit-any */

import { google } from "googleapis";
import { env } from "~/env.js";

/**
 * Google Analytics Service Implementation
 * Handles all interactions with the Google Analytics API (GA4)
 */
export class GoogleAnalyticsServiceImpl {
  private analyticsAdmin;
  private analyticsData;

  constructor() {
    this.analyticsAdmin = google.analyticsadmin("v1beta");
    this.analyticsData = google.analyticsdata("v1beta");
  }

  /**
   * Create authenticated client using access token
   */
  private createAuthClient(accessToken: string) {
    const auth = new google.auth.OAuth2();
    auth.setCredentials({ access_token: accessToken });
    return auth;
  }

  /**
   * Create authenticated client using service account
   */
  private createServiceAccountClient() {
    if (!env.GOOGLE_ANALYTICS_SERVICE_ACCOUNT_KEY) {
      throw new Error("Service account key not configured");
    }

    const credentials = JSON.parse(env.GOOGLE_ANALYTICS_SERVICE_ACCOUNT_KEY);
    return new google.auth.GoogleAuth({
      credentials,
      scopes: [
        "https://www.googleapis.com/auth/analytics.readonly",
        "https://www.googleapis.com/auth/analytics.manage.users.readonly",
      ],
    });
  }

  /**
   * Get all Analytics accounts accessible to the user
   */
  async getAccounts(accessToken: string): Promise<any[]> {
    try {
      const auth = this.createAuthClient(accessToken);

      const response = await this.analyticsAdmin.accounts.list({
        auth,
      });

      if (!response.data.accounts) {
        return [];
      }

      return response.data.accounts.map((account) => ({
        name: account.name ?? "",
        displayName: account.displayName ?? "",
        regionCode: account.regionCode ?? "",
        createTime: account.createTime ?? "",
        updateTime: account.updateTime ?? "",
      }));
    } catch (error) {
      console.error("Error fetching Analytics accounts:", error);
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to fetch Analytics accounts: ${errorMessage}`);
    }
  }

  /**
   * Get all properties for the user's accounts
   */
  async getProperties(accessToken: string, accountId?: string): Promise<any[]> {
    try {
      const auth = this.createAuthClient(accessToken);
      const properties: any[] = [];

      if (accountId) {
        // Get properties for specific account
        const response = await this.analyticsAdmin.properties.list({
          auth,
          filter: `parent:${accountId}`,
        });

        if (response.data.properties) {
          properties.push(
            ...response.data.properties.map((property) => ({
              name: property.name ?? "",
              propertyId: property.name?.split("/").pop() ?? "",
              displayName: property.displayName ?? "",
              propertyType: property.propertyType ?? "PROPERTY_TYPE_ORDINARY",
              createTime: property.createTime ?? "",
              updateTime: property.updateTime ?? "",
              parent: property.parent ?? "",
              timeZone: property.timeZone ?? "",
              currencyCode: property.currencyCode ?? "",
            })),
          );
        }
      } else {
        // Get all accounts first, then get properties for each
        const accounts = await this.getAccounts(accessToken);

        for (const account of accounts) {
          const response = await this.analyticsAdmin.properties.list({
            auth,
            filter: `parent:${account.name}`,
          });

          if (response.data.properties) {
            properties.push(
              ...response.data.properties.map((property) => ({
                name: property.name ?? "",
                propertyId: property.name?.split("/").pop() ?? "",
                displayName: property.displayName ?? "",
                propertyType: property.propertyType ?? "PROPERTY_TYPE_ORDINARY",
                createTime: property.createTime ?? "",
                updateTime: property.updateTime ?? "",
                parent: property.parent ?? "",
                timeZone: property.timeZone ?? "",
                currencyCode: property.currencyCode ?? "",
              })),
            );
          }
        }
      }

      return properties;
    } catch (error) {
      console.error("Error fetching Analytics properties:", error);
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to fetch Analytics properties: ${errorMessage}`);
    }
  }

  /**
   * Get analytics data for a specific property
   */
  async getAnalyticsData(
    accessToken: string,
    propertyId: string,
    startDate = "7daysAgo",
    endDate = "today",
  ): Promise<any> {
    try {
      const auth = this.createAuthClient(accessToken);

      // Construct the property name in the format properties/{propertyId}
      const propertyName = propertyId.startsWith("properties/")
        ? propertyId
        : `properties/${propertyId}`;

      const response = await this.analyticsData.properties.runReport({
        auth,
        property: propertyName,
        requestBody: {
          dateRanges: [{ startDate, endDate }],
          dimensions: [
            { name: "date" },
            { name: "country" },
            { name: "deviceCategory" },
          ],
          metrics: [
            { name: "activeUsers" },
            { name: "newUsers" },
            { name: "sessions" },
            { name: "screenPageViews" },
            { name: "bounceRate" },
            { name: "averageSessionDuration" },

            // User Metrics - Commented for later use

            // Session Metrics - Commented for later use
            // { name: "sessionsPerUser" },
            // { name: "sessionEngagementRate" },
            // { name: "sessionConversionRate" },

            // Page/Screen Metrics - Commented for later use
            // { name: "screenPageViewsPerSession" },
            // { name: "screenPageViewsPerUser" },
            // { name: "uniquePageviews" },
            // { name: "uniquePageviewsPerSession" },
            // { name: "uniquePageviewsPerUser" },
            // { name: "pageViews" },
            // { name: "pageViewsPerSession" },
            // { name: "pageViewsPerUser" },

            // Event Metrics - Commented for later use
            // { name: "eventCount" },
            // { name: "eventCountPerSession" },
            // { name: "eventCountPerUser" },
            // { name: "uniqueEvents" },
            // { name: "uniqueEventsPerSession" },
            // { name: "uniqueEventsPerUser" },

            // E-commerce Metrics - Commented for later use
            // { name: "transactions" },
            // { name: "transactionsPerSession" },
            // { name: "transactionsPerUser" },
            // { name: "transactionRevenue" },
            // { name: "transactionRevenuePerSession" },
            // { name: "transactionRevenuePerUser" },
            // { name: "averageOrderValue" },
            // { name: "itemsViewed" },
            // { name: "itemsViewedPerSession" },
            // { name: "itemsViewedPerUser" },
            // { name: "itemsPurchased" },
            // { name: "itemsPurchasedPerSession" },
            // { name: "itemsPurchasedPerUser" },
            // { name: "itemRevenue" },
            // { name: "itemRevenuePerSession" },
            // { name: "itemRevenuePerUser" },
            // { name: "itemViewEvents" },
            // { name: "itemViewEventsPerSession" },
            // { name: "itemViewEventsPerUser" },
            // { name: "itemPurchaseEvents" },
            // { name: "itemPurchaseEventsPerSession" },
            // { name: "itemPurchaseEventsPerUser" },

            // Conversion Metrics - Commented for later use
            // { name: "conversions" },
            // { name: "conversionsPerSession" },
            // { name: "conversionsPerUser" },
            // { name: "conversionRate" },
            // { name: "conversionRatePerSession" },
            // { name: "conversionRatePerUser" },
            // { name: "conversionValue" },
            // { name: "conversionValuePerSession" },
            // { name: "conversionValuePerUser" },

            // Engagement Metrics - Commented for later use
            // { name: "engagementRate" },
            // { name: "engagementRatePerSession" },
            // { name: "engagementRatePerUser" },
            // { name: "engagementTime" },
            // { name: "engagementTimePerSession" },
            // { name: "engagementTimePerUser" },

            // Traffic Source Metrics - Commented for later use
            // { name: "sessionsPerUserBySessionSource" },
            // { name: "sessionsPerUserBySessionMedium" },
            // { name: "sessionsPerUserBySessionCampaign" },
            // { name: "sessionsPerUserBySessionSourceMedium" },
            // { name: "sessionsPerUserBySessionCampaignSource" },
            // { name: "sessionsPerUserBySessionCampaignMedium" },
            // { name: "sessionsPerUserBySessionCampaignSourceMedium" },

            // Geographic Metrics - Commented for later use
            // { name: "sessionsPerUserByCountry" },
            // { name: "sessionsPerUserByRegion" },
            // { name: "sessionsPerUserByCity" },

            // Device Metrics - Commented for later use
            // { name: "sessionsPerUserByDeviceCategory" },
            // { name: "sessionsPerUserByBrowser" },
            // { name: "sessionsPerUserByOperatingSystem" },
            // { name: "sessionsPerUserByDeviceModel" },

            // Content Metrics - Commented for later use
            // { name: "sessionsPerUserByPagePath" },
            // { name: "sessionsPerUserByPageTitle" },
            // { name: "sessionsPerUserByPagePathPlusQueryString" },
            // { name: "sessionsPerUserByPagePathLevel1" },
            // { name: "sessionsPerUserByPagePathLevel2" },
            // { name: "sessionsPerUserByPagePathLevel3" },
            // { name: "sessionsPerUserByPagePathLevel4" },

            // Custom Metrics - Commented for later use (if configured)
            // { name: "customEvent:custom_metric_1" },
            // { name: "customEvent:custom_metric_2" },
            // { name: "customEvent:custom_metric_3" },
            // { name: "customEvent:custom_metric_4" },
            // { name: "customEvent:custom_metric_5" },

            // Audience Metrics - Commented for later use
            // { name: "audienceName" },
            // { name: "audienceId" },
            // { name: "audienceDescription" },
            // { name: "audienceMembershipDuration" },
            // { name: "audienceActiveUsers" },
            // { name: "audienceNewUsers" },
            // { name: "audienceReturningUsers" },

            // Cohort Metrics - Commented for later use
            // { name: "cohortActiveUsers" },
            // { name: "cohortTotalUsers" },
            // { name: "cohortRetentionRate" },
            // { name: "cohortReturningUsers" },
            // { name: "cohortNewUsers" },

            // Lifetime Value Metrics - Commented for later use
            // { name: "lifetimeValue" },
            // { name: "lifetimeValuePerUser" },
            // { name: "lifetimeValuePerSession" },

            // Search Metrics - Commented for later use
            // { name: "searchSessions" },
            // { name: "searchSessionsPerUser" },
            // { name: "searchUniques" },
            // { name: "searchUniquesPerUser" },
            // { name: "searchResultViews" },
            // { name: "searchResultViewsPerUser" },
            // { name: "searchResultViewsPerSession" },

            // App Metrics - Commented for later use (for mobile apps)
            // { name: "appInstalls" },
            // { name: "appInstallsPerUser" },
            // { name: "appUninstalls" },
            // { name: "appUninstallsPerUser" },
            // { name: "appCrashes" },
            // { name: "appCrashesPerUser" },
            // { name: "appSessions" },
            // { name: "appSessionsPerUser" },

            // Video Metrics - Commented for later use (if video tracking is enabled)
            // { name: "videoViews" },
            // { name: "videoViewsPerUser" },
            // { name: "videoViewsPerSession" },
            // { name: "videoEngagementRate" },
            // { name: "videoAverageWatchTime" },
            // { name: "videoWatchTime" },

            // Social Metrics - Commented for later use
            // { name: "socialInteractions" },
            // { name: "socialInteractionsPerUser" },
            // { name: "socialInteractionsPerSession" },
            // { name: "socialShares" },
            // { name: "socialSharesPerUser" },
            // { name: "socialSharesPerSession" },

            // Form Metrics - Commented for later use
            // { name: "formSubmissions" },
            // { name: "formSubmissionsPerUser" },
            // { name: "formSubmissionsPerSession" },
            // { name: "formViews" },
            // { name: "formViewsPerUser" },
            // { name: "formViewsPerSession" },
            // { name: "formConversionRate" },

            // Scroll Metrics - Commented for later use
            // { name: "scrollDepth" },
            // { name: "scrollDepthPerUser" },
            // { name: "scrollDepthPerSession" },

            // Click Metrics - Commented for later use
            // { name: "clicks" },
            // { name: "clicksPerUser" },
            // { name: "clicksPerSession" },
            // { name: "clickThroughRate" },

            // Impression Metrics - Commented for later use
            // { name: "impressions" },
            // { name: "impressionsPerUser" },
            // { name: "impressionsPerSession" },

            // Error Metrics - Commented for later use
            // { name: "errors" },
            // { name: "errorsPerUser" },
            // { name: "errorsPerSession" },
            // { name: "errorRate" },

            // Performance Metrics - Commented for later use
            // { name: "pageLoadTime" },
            // { name: "pageLoadTimePerUser" },
            // { name: "pageLoadTimePerSession" },
            // { name: "serverResponseTime" },
            // { name: "serverResponseTimePerUser" },
            // { name: "serverResponseTimePerSession" },

            // Custom Dimensions - Commented for later use (if configured)
            // { name: "customEvent:custom_dimension_1" },
            // { name: "customEvent:custom_dimension_2" },
            // { name: "customEvent:custom_dimension_3" },
            // { name: "customEvent:custom_dimension_4" },
            // { name: "customEvent:custom_dimension_5" },
          ],
        },
      });

      const data = response.data;

      return {
        dimensionHeaders: data.dimensionHeaders ?? [],
        metricHeaders: data.metricHeaders ?? [],
        rows: data.rows ?? [],
        totals: data.totals ?? [],
        maximums: data.maximums ?? [],
        minimums: data.minimums ?? [],
        rowCount: data.rowCount ?? 0,
      };
    } catch (error) {
      console.error("Error fetching analytics data:", error);
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to fetch analytics data: ${errorMessage}`);
    }
  }

  /**
   * Get detailed information about a specific property
   */
  async getPropertyDetails(
    accessToken: string,
    propertyId: string,
  ): Promise<any> {
    try {
      const auth = this.createAuthClient(accessToken);

      // Construct the property name in the format properties/{propertyId}
      const propertyName = propertyId.startsWith("properties/")
        ? propertyId
        : `properties/${propertyId}`;

      const response = await this.analyticsAdmin.properties.get({
        auth,
        name: propertyName,
      });

      const property = response.data;

      if (!property) {
        throw new Error(`Property ${propertyId} not found`);
      }

      // Get data retention settings
      let dataRetentionSettings = {
        eventDataRetention: "FOURTEEN_MONTHS",
        resetUserDataOnNewActivity: true,
      };

      try {
        const retentionResponse =
          await this.analyticsAdmin.properties.getDataRetentionSettings({
            auth,
            name: `${propertyName}/dataRetentionSettings`,
          });

        if (retentionResponse.data) {
          dataRetentionSettings = {
            eventDataRetention:
              retentionResponse.data.eventDataRetention ?? "FOURTEEN_MONTHS",
            resetUserDataOnNewActivity:
              retentionResponse.data.resetUserDataOnNewActivity ?? true,
          };
        }
      } catch (retentionError) {
        console.warn(
          "Could not fetch data retention settings:",
          retentionError,
        );
      }

      return {
        name: property.name ?? "",
        propertyId: property.name?.split("/").pop() ?? "",
        displayName: property.displayName ?? "",
        propertyType: property.propertyType ?? "PROPERTY_TYPE_ORDINARY",
        createTime: property.createTime ?? "",
        updateTime: property.updateTime ?? "",
        parent: property.parent ?? "",
        timeZone: property.timeZone ?? "",
        currencyCode: property.currencyCode ?? "",
        industryCategory: property.industryCategory ?? "UNSPECIFIED",
        serviceLevel: property.serviceLevel ?? "GOOGLE_ANALYTICS_STANDARD",
        dataRetentionSettings,
      };
    } catch (error) {
      console.error("Error fetching property details:", error);
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to fetch property details: ${errorMessage}`);
    }
  }
}

// Export singleton instance
export const googleAnalyticsService = new GoogleAnalyticsServiceImpl();
