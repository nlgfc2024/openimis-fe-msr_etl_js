// Disabled due to consistency with other modules
/* eslint-disable default-param-last */
import { formatServerError, formatGraphQLError, parseData, pageInfo } from "@openimis/fe-core";
import { REQUEST, SUCCESS, ERROR, CLEAR } from "./util/action-type";
import { DEFAULT_SOURCE_TYPE, MSR_ETL_JOB_TYPE } from "./constants";

export const ACTION_TYPE = {
  // Schedule UBR individuals import (background job)
  SCHEDULE_UBR_INDIVIDUALS_IMPORT: "MSR_ETL_SCHEDULE_UBR_INDIVIDUALS_IMPORT",

  // Fetch UBR locations for the District/TA/GVH cascading dropdown options
  // and the sync log page's code-to-name lookup
  FETCH_UBR_LOCATION_OPTIONS: "MSR_ETL_FETCH_UBR_LOCATION_OPTIONS",

  // Schedule full UBR location import (background job)
  SCHEDULE_UBR_LOCATIONS_IMPORT: "MSR_ETL_SCHEDULE_UBR_LOCATIONS_IMPORT",

  // Duplicate-submission guard: is a job of this type already active?
  FETCH_ACTIVE_MSR_ETL_JOB: "MSR_ETL_FETCH_ACTIVE_MSR_ETL_JOB",

  // Per-unit staging/sync status for the sync-log page
  FETCH_MSR_ETL_SYNC_UNITS: "MSR_ETL_FETCH_MSR_ETL_SYNC_UNITS",

  // Recent jobs list for the Logs tab
  FETCH_RECENT_MSR_ETL_JOBS: "MSR_ETL_FETCH_RECENT_MSR_ETL_JOBS",

  // Available data source_types for the source selector (msr_etl_source_types query)
  FETCH_MSR_ETL_SOURCE_TYPES: "MSR_ETL_FETCH_MSR_ETL_SOURCE_TYPES",
};

const JOB_TYPE_TO_CLIENT_MUTATION_ID_FIELD = {
  [MSR_ETL_JOB_TYPE.UBR_INDIVIDUALS_IMPORT]: "scheduledUbrIndividualsImportClientMutationId",
  [MSR_ETL_JOB_TYPE.UBR_LOCATIONS_IMPORT]: "scheduledUbrLocationsImportClientMutationId",
};

const JOB_TYPE_TO_SOURCE_TYPE_FIELD = {
  [MSR_ETL_JOB_TYPE.UBR_INDIVIDUALS_IMPORT]: "scheduledUbrIndividualsImportSourceType",
  [MSR_ETL_JOB_TYPE.UBR_LOCATIONS_IMPORT]: "scheduledUbrLocationsImportSourceType",
};

// The source a job ran on, from its params (a JSON string over GraphQL)
function jobSourceType(params) {
  let parsed = params;
  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch (e) {
      parsed = {};
    }
  }
  return parsed?.source_type || DEFAULT_SOURCE_TYPE;
}

const INITIAL_STATE = {
  // clientMutationId is set on dispatch, before the response returns
  schedulingUbrIndividualsImport: false,
  errorScheduleUbrIndividualsImport: null,
  scheduledUbrIndividualsImportClientMutationId: null,
  // The tracked job's own source, so its messages don't follow the picker
  scheduledUbrIndividualsImportSourceType: null,

  // District/TA/GVH cascading dropdown options
  fetchingUbrLocationOptions: false,
  ubrLocationOptionBatches: [],
  errorUbrLocationOptions: null,

  // Schedule UBR locations import
  schedulingUbrLocationsImport: false,
  errorScheduleUbrLocationsImport: null,
  scheduledUbrLocationsImportClientMutationId: null,
  scheduledUbrLocationsImportSourceType: null,

  // Sync-log page
  fetchingMsrEtlSyncUnits: false,
  msrEtlSyncUnits: [],
  msrEtlSyncUnitsCount: 0,
  msrEtlSyncUnitsTotalCount: 0,
  errorMsrEtlSyncUnits: null,

  // Logs tab
  fetchingRecentMsrEtlJobs: false,
  fetchedRecentMsrEtlJobs: false,
  recentMsrEtlJobs: [],
  recentMsrEtlJobsPageInfo: {},
  recentMsrEtlJobsTotalCount: 0,
  errorRecentMsrEtlJobs: null,

  // Source selector
  fetchingMsrEtlSourceTypes: false,
  fetchedMsrEtlSourceTypes: false,
  individualSourceTypes: [],
  locationSourceTypes: [],
  errorMsrEtlSourceTypes: null,
};

function mergeLocationBatches(previousBatches = [], incomingBatches = []) {
  const byType = new Map();

  previousBatches.forEach((batch) => {
    if (batch?.dataType) {
      byType.set(batch.dataType, batch);
    }
  });

  incomingBatches.forEach((batch) => {
    if (batch?.dataType) {
      byType.set(batch.dataType, batch);
    }
  });

  return Array.from(byType.values());
}

/**
 * MSR ETL reducer handles all state changes for location and individual data fetching.
 * @param {object} state - Current Redux state
 * @param {object} action - Redux action with type and payload
 * @returns {object} Updated state
 */
function reducer(state = INITIAL_STATE, action) {
  switch (action.type) {
    // -------------------------
    // Schedule UBR individuals import
    // -------------------------
    case REQUEST(ACTION_TYPE.SCHEDULE_UBR_INDIVIDUALS_IMPORT):
      return {
        ...state,
        schedulingUbrIndividualsImport: true,
        errorScheduleUbrIndividualsImport: null,
        scheduledUbrIndividualsImportClientMutationId: action.meta?.clientMutationId ?? null,
        scheduledUbrIndividualsImportSourceType: action.meta?.sourceType || DEFAULT_SOURCE_TYPE,
      };

    case SUCCESS(ACTION_TYPE.SCHEDULE_UBR_INDIVIDUALS_IMPORT): {
      const error = formatGraphQLError(action.payload);
      return {
        ...state,
        schedulingUbrIndividualsImport: false,
        errorScheduleUbrIndividualsImport: error,
        scheduledUbrIndividualsImportClientMutationId: error
          ? null
          : state.scheduledUbrIndividualsImportClientMutationId,
        scheduledUbrIndividualsImportSourceType: error
          ? null
          : state.scheduledUbrIndividualsImportSourceType,
      };
    }

    case ERROR(ACTION_TYPE.SCHEDULE_UBR_INDIVIDUALS_IMPORT):
      return {
        ...state,
        schedulingUbrIndividualsImport: false,
        errorScheduleUbrIndividualsImport: formatServerError(action.payload),
        scheduledUbrIndividualsImportClientMutationId: null,
        scheduledUbrIndividualsImportSourceType: null,
      };

    case CLEAR(ACTION_TYPE.SCHEDULE_UBR_INDIVIDUALS_IMPORT):
      return {
        ...state,
        schedulingUbrIndividualsImport: false,
        errorScheduleUbrIndividualsImport: null,
        scheduledUbrIndividualsImportClientMutationId: null,
        scheduledUbrIndividualsImportSourceType: null,
      };

    // -------------------------
    // UBR location dropdown options
    // -------------------------
    case REQUEST(ACTION_TYPE.FETCH_UBR_LOCATION_OPTIONS):
      return {
        ...state,
        fetchingUbrLocationOptions: true,
        errorUbrLocationOptions: null,
      };

    case SUCCESS(ACTION_TYPE.FETCH_UBR_LOCATION_OPTIONS):
      return {
        ...state,
        fetchingUbrLocationOptions: false,
        ubrLocationOptionBatches: mergeLocationBatches(
          state.ubrLocationOptionBatches,
          action.payload.data?.msrUbrLocations?.batches ?? [],
        ),
        errorUbrLocationOptions: formatGraphQLError(action.payload),
      };

    case ERROR(ACTION_TYPE.FETCH_UBR_LOCATION_OPTIONS):
      return {
        ...state,
        fetchingUbrLocationOptions: false,
        errorUbrLocationOptions: formatServerError(action.payload),
      };

    // -------------------------
    // Schedule UBR locations import
    // -------------------------
    case REQUEST(ACTION_TYPE.SCHEDULE_UBR_LOCATIONS_IMPORT):
      return {
        ...state,
        schedulingUbrLocationsImport: true,
        errorScheduleUbrLocationsImport: null,
        scheduledUbrLocationsImportClientMutationId: action.meta?.clientMutationId ?? null,
        scheduledUbrLocationsImportSourceType: action.meta?.sourceType || DEFAULT_SOURCE_TYPE,
      };

    case SUCCESS(ACTION_TYPE.SCHEDULE_UBR_LOCATIONS_IMPORT):
      return {
        ...state,
        schedulingUbrLocationsImport: false,
        errorScheduleUbrLocationsImport: formatGraphQLError(action.payload),
      };

    case ERROR(ACTION_TYPE.SCHEDULE_UBR_LOCATIONS_IMPORT):
      return {
        ...state,
        schedulingUbrLocationsImport: false,
        errorScheduleUbrLocationsImport: formatServerError(action.payload),
      };

    case CLEAR(ACTION_TYPE.SCHEDULE_UBR_LOCATIONS_IMPORT):
      return {
        ...state,
        schedulingUbrLocationsImport: false,
        errorScheduleUbrLocationsImport: null,
        scheduledUbrLocationsImportClientMutationId: null,
        scheduledUbrLocationsImportSourceType: null,
      };

    // -------------------------
    // Active job check (duplicate-submission guard)
    // -------------------------
    case SUCCESS(ACTION_TYPE.FETCH_ACTIVE_MSR_ETL_JOB): {
      const field = JOB_TYPE_TO_CLIENT_MUTATION_ID_FIELD[action.meta?.jobType];
      const activeJob = action.payload.data?.asyncJobs?.edges?.[0]?.node;
      // never overwrite a job already tracked from this page (e.g. just scheduled)
      if (!field || !activeJob?.clientMutationId || state[field]) return state;
      return {
        ...state,
        [field]: activeJob.clientMutationId,
        [JOB_TYPE_TO_SOURCE_TYPE_FIELD[action.meta.jobType]]: jobSourceType(activeJob.params),
      };
    }

    // -------------------------
    // Sync-log page
    // -------------------------
    case REQUEST(ACTION_TYPE.FETCH_MSR_ETL_SYNC_UNITS):
      return {
        ...state,
        fetchingMsrEtlSyncUnits: true,
        errorMsrEtlSyncUnits: null,
      };

    case SUCCESS(ACTION_TYPE.FETCH_MSR_ETL_SYNC_UNITS): {
      const result = action.payload.data?.msrEtlSyncUnits;
      return {
        ...state,
        fetchingMsrEtlSyncUnits: false,
        msrEtlSyncUnits: result?.units ?? [],
        msrEtlSyncUnitsCount: result?.count ?? 0,
        msrEtlSyncUnitsTotalCount: result?.totalCount ?? 0,
        errorMsrEtlSyncUnits: formatGraphQLError(action.payload),
      };
    }

    case ERROR(ACTION_TYPE.FETCH_MSR_ETL_SYNC_UNITS):
      return {
        ...state,
        fetchingMsrEtlSyncUnits: false,
        errorMsrEtlSyncUnits: formatServerError(action.payload),
      };

    case CLEAR(ACTION_TYPE.FETCH_MSR_ETL_SYNC_UNITS):
      return {
        ...state,
        fetchingMsrEtlSyncUnits: false,
        msrEtlSyncUnits: [],
        msrEtlSyncUnitsCount: 0,
        msrEtlSyncUnitsTotalCount: 0,
        errorMsrEtlSyncUnits: null,
      };

    // -------------------------
    // Logs tab
    // -------------------------
    case REQUEST(ACTION_TYPE.FETCH_RECENT_MSR_ETL_JOBS):
      return {
        ...state,
        fetchingRecentMsrEtlJobs: true,
        fetchedRecentMsrEtlJobs: false,
        errorRecentMsrEtlJobs: null,
      };

    case SUCCESS(ACTION_TYPE.FETCH_RECENT_MSR_ETL_JOBS):
      return {
        ...state,
        fetchingRecentMsrEtlJobs: false,
        fetchedRecentMsrEtlJobs: true,
        recentMsrEtlJobs: parseData(action.payload.data?.asyncJobs),
        recentMsrEtlJobsPageInfo: pageInfo(action.payload.data?.asyncJobs),
        recentMsrEtlJobsTotalCount: action.payload.data?.asyncJobs?.totalCount ?? 0,
        errorRecentMsrEtlJobs: formatGraphQLError(action.payload),
      };

    case ERROR(ACTION_TYPE.FETCH_RECENT_MSR_ETL_JOBS):
      return {
        ...state,
        fetchingRecentMsrEtlJobs: false,
        errorRecentMsrEtlJobs: formatServerError(action.payload),
      };

    // -------------------------
    // Source selector
    // -------------------------
    case REQUEST(ACTION_TYPE.FETCH_MSR_ETL_SOURCE_TYPES):
      return {
        ...state,
        fetchingMsrEtlSourceTypes: true,
        fetchedMsrEtlSourceTypes: false,
        errorMsrEtlSourceTypes: null,
      };

    case SUCCESS(ACTION_TYPE.FETCH_MSR_ETL_SOURCE_TYPES): {
      const error = formatGraphQLError(action.payload);
      if (error) {
        return {
          ...state,
          fetchingMsrEtlSourceTypes: false,
          fetchedMsrEtlSourceTypes: false,
          errorMsrEtlSourceTypes: error,
        };
      }
      const result = action.payload.data?.msrEtlSourceTypes;
      return {
        ...state,
        fetchingMsrEtlSourceTypes: false,
        fetchedMsrEtlSourceTypes: true,
        individualSourceTypes: result?.individualSourceTypes ?? [],
        locationSourceTypes: result?.locationSourceTypes ?? [],
        errorMsrEtlSourceTypes: null,
      };
    }

    case ERROR(ACTION_TYPE.FETCH_MSR_ETL_SOURCE_TYPES):
      return {
        ...state,
        fetchingMsrEtlSourceTypes: false,
        fetchedMsrEtlSourceTypes: false,
        errorMsrEtlSourceTypes: formatServerError(action.payload),
      };

    default:
      return state;
  }
}

export default reducer;
