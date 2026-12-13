export default function PageHeader({ title, action, testId, children }) {
  return (
    <header className="flex flex-wrap items-center gap-x-3 gap-y-4">
      <h1 className="mr-auto text-[26px] font-bold leading-tight tracking-tight sm:text-[30px]" data-testid={testId}>
        {title}
      </h1>
      {children}
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </header>
  );
}
