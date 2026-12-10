import { CaseMode, ImpactMetricKey, MetricKey } from '../types';

type CaseModeMetrics = {
    cases: ImpactMetricKey;
    uncomplicatedCases: ImpactMetricKey;
    severeCases: ImpactMetricKey;
};

export const CASE_MODE_METRICS: Record<CaseMode, CaseModeMetrics> = {
    cases: {
        cases: MetricKey.Cases,
        uncomplicatedCases: MetricKey.UncomplicatedCases,
        severeCases: MetricKey.SevereCases,
    },
    incidence: {
        cases: MetricKey.Incidence,
        uncomplicatedCases: MetricKey.UncomplicatedIncidence,
        severeCases: MetricKey.SevereIncidence,
    },
};

export const isShownInCaseMode = (
    metric: MetricKey,
    caseMode: CaseMode,
): boolean => {
    const otherMode: CaseMode = caseMode === 'cases' ? 'incidence' : 'cases';
    return !(
        Object.values(CASE_MODE_METRICS[otherMode]) as MetricKey[]
    ).includes(metric);
};
