# Shopping Cart and Order Management

## Implemented Features

- Global shopping cart using React Context
- Persistent cart using localStorage
- Product quantity management
- Inventory availability checks
- Checkout form and delivery address validation
- Authenticated order placement
- Cash on Delivery demo payment method
- Server-side price calculation
- Transaction-based inventory updates
- Idempotent order creation
- Customer order history
- Individual order details
- Order progress timeline
- Account dashboard integration
- Checkout confirmation navigation

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/orders | Create an order |
| GET | /api/orders | List customer orders |
| GET | /api/orders/:id | Retrieve an individual order |

All order endpoints require authentication.

## Local Database Setup

Start MongoDB and Redis:

docker compose -f docker/local/compose.yaml -f docker/local/compose.replica.yaml up -d

For a new MongoDB instance, initialize the replica set:

docker exec -it local-mongo-1 mongosh

Inside mongosh, execute:

rs.initiate({_id:"rs0",members:[{_id:0,host:"localhost:27017"}]})

Wait until the replica set becomes primary.

## MongoDB Connection

mongodb://127.0.0.1:27017/ecommerce?replicaSet=rs0&directConnection=true

## Current Limitations

- Cash on Delivery is a demonstration payment method.
- No actual payment or shipment occurs.
- Authentication state resets on a full browser refresh.
- Order progress is not connected to a courier service.
- Order cancellation and inventory restoration are not implemented.
- Checkout retry state is not persisted across browser reloads.
- Local MongoDB uses a single-node replica set.
- Production security and performance testing remain pending.

## Future Improvements

- Stripe payment integration
- Persistent authentication
- Saved delivery addresses
- Order cancellation and refunds
- Admin order management
- Real-time order status updates
- AI-powered product recommendations
