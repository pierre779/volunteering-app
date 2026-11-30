const app = express();

app.use(cors({
    origin: "http://localhost:5173"
}));

app.use(express.json());

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/opportunities", opportunityRoutes);
app.use("/api/v1/applications", applicationRoutes);

app.listen(5000, () => {
    console.log("Express server running on port 5000");
});