import { useState } from "react";
import { registerOrg } from "../api/auth";
import Input from "../components/Input";
import Button from "../components/Button";

export default function Register() {
  const [form, setForm] = useState({
    orgName: "",
    orgEmail: "",
    adminName: "",
    adminEmail: "",
    adminPassword: ""
  });

  const update = (key, val) => setForm({ ...form, [key]: val });

  const submit = async () => {
    try {
      const { data } = await registerOrg(form);
      alert("Registered!");
    } catch (err) {
      alert("Error creating organisation");
    }
  };

  return (
    <div className="max-w-md mx-auto mt-20 p-6 border rounded">
      <h1 className="text-xl font-bold mb-4">Register Organisation</h1>

      {Object.keys(form).map(key => (
        <Input
          key={key}
          label={key}
          value={form[key]}
          onChange={(e) => update(key, e.target.value)}
        />
      ))}

      <Button onClick={submit}>Register</Button>
    </div>
  );
}
