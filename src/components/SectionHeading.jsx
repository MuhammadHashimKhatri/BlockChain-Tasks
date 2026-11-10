export default function SectionHeading({ tag, title, subtitle }) {
    return (<div className="mx-auto mb-10 max-w-2xl text-center">
      <span className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-400">{tag}</span>
      <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">{title}</h2>
      <p className="mt-3 text-gray-400">{subtitle}</p>
    </div>);
}
