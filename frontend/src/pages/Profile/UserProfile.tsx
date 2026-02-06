import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "@/services/api";
import Profile from "./Profile";

export default function UserProfile() {
  const { id } = useParams();
  const [otherUser, setOtherUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await api.get(`/users/${id}`);
        setOtherUser(response.data.user);
      } catch (err) {
        console.error("Kon user niet ophalen:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [id]);

  if (loading) return <p className="p-6">Loading...</p>;
  if (!otherUser) return <p className="p-6">User niet gevonden.</p>;

  return <Profile userOverride={otherUser} />;
}