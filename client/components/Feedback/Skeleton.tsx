
type Props = {
    className?: string;
}

export function FeedbackSkeleton({className}: Props) {
    return <div className={`animate-pulse rounded-md bg-slate-200 ${className ?? ""}`} />;
}