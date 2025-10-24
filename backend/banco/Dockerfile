# Multi-stage Dockerfile for .NET 9.0 API
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS base
WORKDIR /app
EXPOSE 5014
ENV ASPNETCORE_URLS=http://+:5014

FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

# Copy csproj and restore dependencies (better caching)
COPY ["banco.csproj", "."]
RUN dotnet restore "banco.csproj"

# Copy everything else and build
COPY . .
RUN dotnet build "banco.csproj" -c Release -o /app/build

FROM build AS publish
RUN dotnet publish "banco.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM base AS final
WORKDIR /app

# Create non-root user for security
RUN groupadd -r appuser && useradd -r -g appuser appuser

# Copy published app
COPY --from=publish /app/publish .

# Change ownership to non-root user
RUN chown -R appuser:appuser /app
USER appuser

ENTRYPOINT ["dotnet", "banco.dll"]
