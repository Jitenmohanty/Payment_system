export default function Input({ label, ...props }) {
  return (
    <div className="mb-3">
      <label className="block mb-1 text-sm font-medium">{label}</label>
      <input
        {...props}
        className="w-full p-2 border rounded focus:outline-blue-500"
      />
    </div>
  );
}
